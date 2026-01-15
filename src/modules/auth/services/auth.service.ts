import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { UsersService } from "src/modules/users/services/users.service";
import { AuthResponseDto, LoginDto, RegisterDto } from "../dto";
import { plainToInstance } from "class-transformer";
import { UserResponseDto } from "src/modules/users/dto";
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService{
    constructor(
        private userService:UsersService,
        private jwtService:JwtService,
        private configService:ConfigService
    ){}

    async register(registerDto:RegisterDto):Promise<AuthResponseDto> {
       const user  =  await this.userService.create(registerDto)
       const tokens = await this.generateTokens(user.id,user.email)
        const userResponse = plainToInstance(UserResponseDto,user,{
            excludeExtraneousValues:true
        })
       await this.userService.updateRefreshToken(user.id,tokens.refreshToken)
       return {accessToken:tokens.accessToken,refreshToken:tokens.refreshToken,user:userResponse}
    }

    async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    // TODO 1: Find user by email WITH password
    // Hint: this.usersService.findByEmailWithPassword(loginDto.email)
    // If no user → throw new UnauthorizedException('Invalid credentials')
       const user = await this.userService.findByEmailWithPassword(loginDto.email)
       if(!user)
            throw new UnauthorizedException('Invalid credentials')

    // TODO 2: Validate password
    // Hint: this.usersService.validatePassword(loginDto.password, user.password)
    // If invalid → throw new UnauthorizedException('Invalid credentials')
       const isValidPassword = await this.userService.validatePassword(loginDto.password,user.password)
       if(!isValidPassword)
            throw new UnauthorizedException('Invalid credentials')
    // TODO 3: Generate tokens

        const tokens = await this.generateTokens(user.id,user.email)
    // TODO 4: Save refresh token
       await this.userService.updateRefreshToken(user.id,tokens.refreshToken)
    // TODO 5: Transform user to UserResponseDto
        const userResponse = plainToInstance(UserResponseDto,user,{
            excludeExtraneousValues:true
        })
    // TODO 6: Return response
        return {accessToken:tokens.accessToken, refreshToken:tokens.refreshToken, user:userResponse}
    }
    
    async logout(userId: string): Promise<void> {
        // TODO: Set refresh token to null
        await  this.userService.updateRefreshToken(userId, null)
    }

    async refreshTokens(userId: string, refreshToken: string): Promise<AuthResponseDto> {
        // TODO 1: Find user by id
        const user = await this.userService.findByIdWithRefreshToken(userId);
       
        if (!user || !user.refreshToken) {
            throw new UnauthorizedException('Invalid refresh token');
        }
        // TODO 2: Verify refresh token matches stored hash
        const isValidToken = await bcrypt.compare(refreshToken,user.refreshToken)
        if(!isValidToken)
            throw new UnauthorizedException('Invalid refresh token')
        // TODO 3: Generate new tokens
        const tokens = await this.generateTokens(userId,user.email)
        // TODO 4: Save new refresh token
        await this.userService.updateRefreshToken(userId, tokens.refreshToken)
        // TODO 5: Return response
        const userResponse = plainToInstance(UserResponseDto,user,{
            excludeExtraneousValues:true
        })
        return {accessToken:tokens.accessToken, refreshToken:tokens.refreshToken, user:userResponse}
    }

    private async generateTokens(userId:string,email:string){
        const payload = {sub:userId, email}

        const [accessToken,refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload,{
                secret:this.configService.getOrThrow<string>('auth.jwtSecret'),
                expiresIn:this.configService.getOrThrow('auth.jwtExpiresIn')
            }),

            this.jwtService.signAsync(payload, {
            secret: this.configService.getOrThrow<string>('auth.jwtRefreshSecret'),
            expiresIn: this.configService.getOrThrow('auth.jwtRefreshExpiresIn'),
            }),
        ])

        return {accessToken, refreshToken}
    }
}