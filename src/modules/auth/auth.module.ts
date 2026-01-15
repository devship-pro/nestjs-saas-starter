import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';
import { UsersService } from '../users/services/users.service';
import { JwtService } from '@nestjs/jwt';
import { JwtStrategy } from './strategies';

@Module({
    imports:[
        TypeOrmModule.forFeature([User])
    ],
    controllers:[AuthController],
    providers:[AuthService,UsersService,JwtService,JwtStrategy],
    exports:[TypeOrmModule]
})
export class AuthModule {}
