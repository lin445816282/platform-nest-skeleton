import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { AuthService } from '../services/auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_ACCESS_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(request: any, payload: any) {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(request);
    const isBlacklisted = await this.redis.get(`auth:blacklist:${token}`);
    if (isBlacklisted) {
      throw new UnauthorizedException('Token宸插け鏁�');
    }

    const user = await this.authService.validateUserById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('鐢ㄦ埛涓嶅瓨鍦�');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException('鐢ㄦ埛璐︽埛寮傚父');
    }

    if (user.isLocked()) {
      throw new UnauthorizedException('鐢ㄦ埛璐︽埛宸茶閿佸畾');
    }

    const roles = await this.authService.getUserRoles(user.id);
    const permissions = await this.authService.getUserPermissions(user.id);

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      realName: user.realName,
      avatarUrl: user.avatarUrl,
      roles: roles.map(role => role.code),
      permissions: permissions.map(permission => permission.code),
      mfaEnabled: user.mfaEnabled,
    };
  }
}