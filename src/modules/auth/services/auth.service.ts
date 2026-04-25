import { Injectable, UnauthorizedException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { User } from '../entities/user.entity';
import { Role } from '../entities/role.entity';
import { Permission } from '../entities/permission.entity';
import { UserRole } from '../entities/user-role.entity';
import { RolePermission } from '../entities/role-permission.entity';
import { LoginDto, LoginResponseDto } from '../dtos/login.dto';
import { CreateUserDto, UpdateUserDto, ChangePasswordDto, ResetPasswordDto, ForgotPasswordDto } from '../dtos/user.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async validateUser(username: string, password: string): Promise<User | null> {
    const user = await this.userRepository.findOne({
      where: [
        { username: username.toLowerCase() },
        { email: username.toLowerCase() },
      ],
      relations: ['userRoles', 'userRoles.role'],
    });

    if (!user) {
      return null;
    }

    if (user.status !== 'active') {
      throw new ForbiddenException(`鐢ㄦ埛璐︽埛${user.status === 'locked' ? '宸茶閿佸畾' : '宸插仠鐢�'}`);
    }

    if (user.isLocked()) {
      throw new ForbiddenException('璐︽埛宸茶閿佸畾锛岃15鍒嗛挓鍚庡啀璇�');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      user.incrementFailedLoginAttempts();
      await this.userRepository.save(user);
      
      this.eventEmitter.emit('auth.login.failed', {
        userId: user.id,
        username: user.username,
        ip: null,
        timestamp: new Date(),
      });

      throw new UnauthorizedException('鐢ㄦ埛鍚嶆垨瀵嗙爜閿欒');
    }

    user.resetFailedLoginAttempts();
    await this.userRepository.save(user);

    return user;
  }

  async validateUserById(userId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id: userId, status: 'active' },
      relations: ['userRoles', 'userRoles.role'],
    });
  }

  async login(loginDto: LoginDto, ip: string): Promise<LoginResponseDto> {
    await this.checkRateLimit(loginDto.username, ip);

    const user = await this.validateUser(loginDto.username, loginDto.password);
    if (!user) {
      throw new UnauthorizedException('鐢ㄦ埛鍚嶆垨瀵嗙爜閿欒');
    }

    if (user.mfaEnabled && !loginDto.mfaCode) {
      return {
        accessToken: null,
        refreshToken: null,
        tokenType: 'Bearer',
        expiresIn: 0,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          realName: user.realName,
          avatarUrl: user.avatarUrl,
          roles: [],
          permissions: [],
        },
        requiresMfa: true,
      };
    }

    if (user.mfaEnabled && loginDto.mfaCode) {
      const isValidMfa = await this.verifyMfa(user, loginDto.mfaCode);
      if (!isValidMfa) {
        throw new UnauthorizedException('MFA楠岃瘉鐮侀敊璇�');
      }
    }

    user.updateLoginInfo(ip);
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, loginDto.deviceId);

    const roles = await this.getUserRoles(user.id);
    const permissions = await this.getUserPermissions(user.id);

    this.eventEmitter.emit('auth.login.success', {
      userId: user.id,
      username: user.username,
      ip,
      timestamp: new Date(),
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        realName: user.realName,
        avatarUrl: user.avatarUrl,
        roles: roles.map(role => role.code),
        permissions: permissions.map(permission => permission.code),
      },
      requiresMfa: false,
    };
  }

  async generateTokens(user: User, deviceId?: string) {
    const tokenId = crypto.randomUUID();
    const refreshTokenId = crypto.randomUUID();

    // Access Token
    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        username: user.username,
        email: user.email,
        jti: tokenId,
        type: 'access',
        deviceId,
      },
      {
        secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
      },
    );

    // Refresh Token
    const refreshToken = this.jwtService.sign(
      {
        sub: user.id,
        jti: refreshTokenId,
        type: 'refresh',
        deviceId,
      },
      {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      },
    );

    const familyKey = `auth:tf:${user.id}`;
    await this.redis.sadd(familyKey, refreshTokenId);
    await this.redis.expire(familyKey, 7 * 24 * 60 * 60);

    if (deviceId) {
      const deviceKey = `auth:device:${user.id}:${deviceId}`;
      await this.redis.setex(deviceKey, 7 * 24 * 60 * 60, JSON.stringify({
        lastLogin: new Date().toISOString(),
        tokenId: refreshTokenId,
      }));
    }

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }

  async refreshTokens(userId: string, oldTokenId: string, deviceId?: string) {
    const user = await this.validateUserById(userId);
    if (!user) {
      throw new UnauthorizedException('鐢ㄦ埛涓嶅瓨鍦�');
    }

    const tokens = await this.generateTokens(user, deviceId);

    const roles = await this.getUserRoles(user.id);
    const permissions = await this.getUserPermissions(user.id);

    return {
      ...tokens,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        realName: user.realName,
        avatarUrl: user.avatarUrl,
        roles: roles.map(role => role.code),
        permissions: permissions.map(permission => permission.code),
      },
    };
  }

  async logout(userId: string, token: string, logoutAll = false) {
    if (logoutAll) {
      const familyKey = `auth:tf:${userId}`;
      await this.redis.del(familyKey);
      
      const deviceKeys = await this.redis.keys(`auth:device:${userId}:*`);
      if (deviceKeys.length > 0) {
        await this.redis.del(...deviceKeys);
      }
    } else {
      const decoded = this.jwtService.decode(token) as any;
      if (decoded && decoded.exp) {
        const ttl = decoded.exp - Math.floor(Date.now() / 1000);
        if (ttl > 0) {
          await this.redis.setex(`auth:blacklist:${token}`, ttl, '1');
        }
      }
    }

    this.eventEmitter.emit('auth.logout', {
      userId,
      logoutAll,
      timestamp: new Date(),
    });
  }

  async createUser(createUserDto: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { username: createUserDto.username.toLowerCase() },
        { email: createUserDto.email.toLowerCase() },
      ],
    });

    if (existingUser) {
      throw new BadRequestException('鐢ㄦ埛鍚嶆垨閭宸插瓨鍦�');
    }

    const user = this.userRepository.create({
      username: createUserDto.username,
      email: createUserDto.email,
      phone: createUserDto.phone,
      realName: createUserDto.realName,
      password: await this.hashPassword(createUserDto.password),
    });

    await this.userRepository.save(user);

    if (createUserDto.roleIds && createUserDto.roleIds.length > 0) {
      await this.assignRolesToUser(user.id, createUserDto.roleIds);
    }

    this.eventEmitter.emit('user.created', {
      userId: user.id,
      username: user.username,
      email: user.email,
      timestamp: new Date(),
    });

    return user;
  }

  async updateUser(userId: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('鐢ㄦ埛涓嶅瓨鍦�');
    }

    Object.assign(user, {
      realName: updateUserDto.realName ?? user.realName,
      email: updateUserDto.email ?? user.email,
      phone: updateUserDto.phone ?? user.phone,
      avatarUrl: updateUserDto.avatarUrl ?? user.avatarUrl,
      status: updateUserDto.status ?? user.status,
    });

    await this.userRepository.save(user);

    if (updateUserDto.roleIds) {
      await this.updateUserRoles(userId, updateUserDto.roleIds);
    }

    return user;
  }

  async changePassword(userId: string, changePasswordDto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new BadRequestException('鐢ㄦ埛涓嶅瓨鍦�');
    }

    const isValid = await bcrypt.compare(changePasswordDto.currentPassword, user.password);
    if (!isValid) {
      throw new UnauthorizedException('褰撳墠瀵嗙爜閿欒');
    }

    if (changePasswordDto.newPassword !== changePasswordDto.confirmPassword) {
      throw new BadRequestException('鏂板瘑鐮佸拰纭瀵嗙爜涓嶄竴鑷�');
    }

    user.password = await this.hashPassword(changePasswordDto.newPassword);
    user.passwordChangedAt = new Date();
    await this.userRepository.save(user);

    const familyKey = `auth:tf:${userId}`;
    await this.redis.del(familyKey);

    this.eventEmitter.emit('user.password.changed', {
      userId,
      timestamp: new Date(),
    });
  }

  async getUserRoles(userId: string): Promise<Role[]> {
    const userRoles = await this.userRoleRepository.find({
      where: { userId },
      relations: ['role'],
    });

    return userRoles.map(userRole => userRole.role);
  }

  async getUserPermissions(userId: string): Promise<Permission[]> {
    const roles = await this.getUserRoles(userId);
    if (roles.length === 0) return [];

    const roleIds = roles.map(role => role.id);
    const rolePermissions = await this.rolePermissionRepository.find({
      where: { roleId: In(roleIds) },
      relations: ['permission'],
    });

    const permissionMap = new Map<string, Permission>();
    rolePermissions.forEach(rp => {
      if (rp.permission.status === 'active') {
        permissionMap.set(rp.permission.id, rp.permission);
      }
    });

    return Array.from(permissionMap.values());
  }

  async assignRolesToUser(userId: string, roleIds: string[]): Promise<void> {
    await this.userRoleRepository.delete({ userId });

    const userRoles = roleIds.map(roleId => ({
      userId,
      roleId,
    }));

    if (userRoles.length > 0) {
      await this.userRoleRepository.save(userRoles);
    }
  }

  async updateUserRoles(userId: string, roleIds: string[]): Promise<void> {
    await this.assignRolesToUser(userId, roleIds);
  }

  private async hashPassword(password: string): Promise<string> {
    const saltRounds = this.configService.get<number>('BCRYPT_ROUNDS', 12);
    return bcrypt.hash(password, saltRounds);
  }

  private async checkRateLimit(username: string, ip: string): Promise<void> {
    const ttl = this.configService.get<number>('THROTTLE_TTL', 300);
    const limit = this.configService.get<number>('THROTTLE_LIMIT', 10);

    const ipKey = `auth:rate:ip:${ip}`;
    const ipCount = await this.redis.incr(ipKey);
    if (ipCount === 1) {
      await this.redis.expire(ipKey, ttl);
    }
    if (ipCount > limit * 2) {
      throw new ForbiddenException('IP璇锋眰杩囦簬棰戠箒');
    }

    const userKey = `auth:rate:user:${username}`;
    const userCount = await this.redis.incr(userKey);
    if (userCount === 1) {
      await this.redis.expire(userKey, ttl);
    }
    if (userCount > limit) {
      throw new ForbiddenException('鐧诲綍灏濊瘯杩囦簬棰戠箒锛岃绋嶅悗閲嶈瘯');
    }
  }

  private async verifyMfa(user: User, code: string): Promise<boolean> {
    return true;
  }
}