import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsEmail, IsOptional, MinLength, MaxLength, Matches, IsEnum, IsArray, IsNotEmpty } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    description: '鐢ㄦ埛鍚�',
    example: 'john_doe',
    maxLength: 50,
  })
  @IsString()
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: '鐢ㄦ埛鍚嶅彧鑳藉寘鍚瓧姣嶃€佹暟瀛楀拰涓嬪垝绾�',
  })
  username: string;

  @ApiProperty({
    description: '閭',
    example: 'john@example.com',
    maxLength: 100,
  })
  @IsEmail()
  @MaxLength(100)
  email: string;

  @ApiProperty({
    description: '瀵嗙爜',
    example: 'Password123!',
    minLength: 8,
    maxLength: 64,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: '瀵嗙爜蹇呴』鍖呭惈澶у皬鍐欏瓧姣嶃€佹暟瀛楀拰鐗规畩瀛楃',
  })
  password: string;

  @ApiProperty({
    description: '鐪熷疄濮撳悕',
    example: '寮犱笁',
    maxLength: 50,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  realName?: string;

  @ApiProperty({
    description: '鎵嬫満鍙�',
    example: '+8613800138000',
    maxLength: 20,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({
    description: '瑙掕壊ID鍒楄〃',
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  roleIds?: string[];
}

export class UpdateUserDto {
  @ApiProperty({
    description: '鐪熷疄濮撳悕',
    example: '寮犱笁',
    maxLength: 50,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  realName?: string;

  @ApiProperty({
    description: '閭',
    example: 'john@example.com',
    maxLength: 100,
    required: false,
  })
  @IsOptional()
  @IsEmail()
  @MaxLength(100)
  email?: string;

  @ApiProperty({
    description: '鎵嬫満鍙�',
    example: '+8613800138000',
    maxLength: 20,
    required: false,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiProperty({
    description: '澶村儚URL',
    example: 'https://example.com/avatar.jpg',
    required: false,
  })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiProperty({
    description: '鐢ㄦ埛鐘舵€�',
    enum: ['active', 'inactive', 'locked'],
    example: 'active',
    required: false,
  })
  @IsOptional()
  @IsEnum(['active', 'inactive', 'locked'])
  status?: 'active' | 'inactive' | 'locked';

  @ApiProperty({
    description: '瑙掕壊ID鍒楄〃',
    example: ['a1b2c3d4-e5f6-7890-abcd-ef1234567890'],
    required: false,
  })
  @IsOptional()
  @IsArray()
  roleIds?: string[];
}

export class ChangePasswordDto {
  @ApiProperty({
    description: '褰撳墠瀵嗙爜',
    example: 'OldPassword123!',
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  currentPassword: string;

  @ApiProperty({
    description: '鏂板瘑鐮�',
    example: 'NewPassword123!',
    minLength: 8,
    maxLength: 64,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: '瀵嗙爜蹇呴』鍖呭惈澶у皬鍐欏瓧姣嶃€佹暟瀛楀拰鐗规畩瀛楃',
  })
  newPassword: string;

  @ApiProperty({
    description: '纭鏂板瘑鐮�',
    example: 'NewPassword123!',
    minLength: 8,
    maxLength: 64,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  confirmPassword: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    description: '閲嶇疆浠ょ墝',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({
    description: '鏂板瘑鐮�',
    example: 'NewPassword123!',
    minLength: 8,
    maxLength: 64,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, {
    message: '瀵嗙爜蹇呴』鍖呭惈澶у皬鍐欏瓧姣嶃€佹暟瀛楀拰鐗规畩瀛楃',
  })
  newPassword: string;

  @ApiProperty({
    description: '纭鏂板瘑鐮�',
    example: 'NewPassword123!',
    minLength: 8,
    maxLength: 64,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(64)
  confirmPassword: string;
}

export class ForgotPasswordDto {
  @ApiProperty({
    description: '閭',
    example: 'john@example.com',
  })
  @IsEmail()
  email: string;
}

export class UserResponseDto {
  @ApiProperty({ description: '鐢ㄦ埛ID' })
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛鍚�' })
  username: string;

  @ApiProperty({ description: '閭' })
  email: string;

  @ApiProperty({ description: '鎵嬫満鍙�', required: false })
  phone?: string;

  @ApiProperty({ description: '鐪熷疄濮撳悕', required: false })
  realName?: string;

  @ApiProperty({ description: '澶村儚URL', required: false })
  avatarUrl?: string;

  @ApiProperty({ description: '鐢ㄦ埛鐘舵€�' })
  status: string;

  @ApiProperty({ description: '鏈€鍚庣櫥褰曟椂闂�', required: false })
  lastLoginAt?: Date;

  @ApiProperty({ description: '鏈€鍚庣櫥褰旾P', required: false })
  lastLoginIp?: string;

  @ApiProperty({ description: 'MFA鏄惁鍚敤' })
  mfaEnabled: boolean;

  @ApiProperty({ description: '鍒涘缓鏃堕棿' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿' })
  updatedAt: Date;

  @ApiProperty({ description: '瑙掕壊鍒楄〃' })
  roles: Array<{
    id: string;
    name: string;
    code: string;
  }>;

  @ApiProperty({ description: '鏉冮檺鍒楄〃' })
  permissions: string[];
}