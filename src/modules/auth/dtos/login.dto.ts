import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength, MaxLength, IsOptional, Matches } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: '鐢ㄦ埛鍚�',
    example: 'admin',
    maxLength: 50,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username: string;

  @ApiProperty({
    description: '瀵嗙爜',
    example: 'Password123!',
    minLength: 8,
    maxLength: 64,
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(64)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: '瀵嗙爜蹇呴』鍖呭惈澶у皬鍐欏瓧姣嶃€佹暟瀛楀拰鐗规畩瀛楃',
  })
  password: string;

  @ApiProperty({
    description: '璁惧鎸囩汗/瀹㈡埛绔疘D',
    example: 'web-client-v1',
    required: false,
  })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiProperty({
    description: 'MFA楠岃瘉鐮�',
    example: '123456',
    required: false,
    maxLength: 6,
  })
  @IsOptional()
  @IsString()
  @MaxLength(6)
  mfaCode?: string;
}

export class LoginResponseDto {
  @ApiProperty({
    description: '璁块棶浠ょ墝',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  })
  accessToken: string;

  @ApiProperty({
    description: '鍒锋柊浠ょ墝',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  refreshToken: string;

  @ApiProperty({
    description: '浠ょ墝绫诲瀷',
    example: 'Bearer',
    default: 'Bearer',
  })
  tokenType: string;

  @ApiProperty({
    description: '璁块棶浠ょ墝杩囨湡鏃堕棿锛堢锛�',
    example: 900,
  })
  expiresIn: number;

  @ApiProperty({
    description: '鐢ㄦ埛淇℃伅',
  })
  user: {
    id: string;
    username: string;
    email: string;
    realName?: string;
    avatarUrl?: string;
    roles: string[];
    permissions: string[];
  };

  @ApiProperty({
    description: '鏄惁闇€瑕丮FA楠岃瘉',
    example: false,
  })
  requiresMfa: boolean;
}

export class RefreshTokenDto {
  @ApiProperty({
    description: '鍒锋柊浠ょ墝',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken: string;
}

export class LogoutDto {
  @ApiProperty({
    description: '鏄惁鐧诲嚭鎵€鏈夎澶�',
    example: false,
    default: false,
  })
  @IsOptional()
  logoutAll?: boolean;
}