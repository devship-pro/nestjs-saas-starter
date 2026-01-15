import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

// This is what's stored inside the JWT token
interface JwtPayload {
  sub: string;    // user id
  email: string;  // user email
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(configService: ConfigService) {
    // Call parent constructor with options
    super({
      jwtFromRequest:ExtractJwt.fromAuthHeaderAsBearerToken() ,
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('auth.jwtSecret')
    });
  }

  /**
   * This runs AFTER token is verified
   * Returns data that will be attached to request.user
   */
  validate(payload: JwtPayload) {
    // TODO: Return user data from payload
    return {
      id: payload.sub,
      email: payload.email,
    };
  }
}