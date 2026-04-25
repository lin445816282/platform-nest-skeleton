import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class SimpleJwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: 'test-jwt-secret-key-for-development-only',
    });
  }

  async validate(payload: any) {
    return {
      id: payload.sub || 'test-user-id',
      username: payload.username || 'testuser',
      email: payload.email || 'test@example.com',
      roles: payload.roles || ['user'],
    };
  }
}