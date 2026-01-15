import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, MaxLength, IsString, MinLength } from "class-validator";

export class LoginDto{
    @IsEmail()
    @IsNotEmpty()
    @MaxLength(255)
    @ApiProperty({example:'John.Doe@gmail.com'})
    email:string;

    @IsString()
    @IsNotEmpty()
    @MinLength(8)
    @MaxLength(100)
    @ApiProperty({example:'StrongP@ss123'})
    password:string;
}