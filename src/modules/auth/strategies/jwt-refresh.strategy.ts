import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';
import { AuthService } from '../services/auth.service';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(
    private readonly configService: ConfigService,
    @InjectRedis() private readonly redis: Redis,
    private readonly authService: AuthService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_REFRESH_SECRET'),
      passReqToCallback: true,
    });
  }

  async validate(request: any, payload: any) {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(request);
    const tokenId = payload.jti;

    if (!tokenId) {
      throw new UnauthorizedException('鏃犳晥鐨勫埛鏂颁护鐗�');
    }

    const familyKey = `auth:tf:${payload.sub}`;
    const isValid = await this.redis.sismember(familyKey, tokenId);
    
    if (!isValid) {
      await this.redis.del(familyKey);
      throw new UnauthorizedException('妫€娴嬪埌寮傚父鍒锋柊琛屼负锛屾墍鏈変細璇濆凡澶辨晥');
    }

    const user = await this.authService.validateUserById(payload.sub);
    if (!user || user.status !== 'active' || user.isLocked()) {
      throw new UnauthorizedException('鐢ㄦ埛璐︽埛寮傚父');
    }

    await this.redis.srem(familyKey, tokenId);

    return {
      userId: payload.sub,
      tokenId,
      deviceId: payload.deviceId,
    };
  }
}