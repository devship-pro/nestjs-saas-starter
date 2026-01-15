import { ApiProperty } from "@nestjs/swagger";
import { UserResponseDto } from "src/modules/users/dto";

export class AuthResponseDto{
    @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
    accessToken:string;
    

    @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
    refreshToken:string;

    @ApiProperty({type:UserResponseDto})
    user:UserResponseDto
}