import { ApiProperty } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class RegisterDto{
    @ApiProperty({example:'John'})
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    firstName:string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    @ApiProperty({example:'Doe'})
    lastName:string;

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