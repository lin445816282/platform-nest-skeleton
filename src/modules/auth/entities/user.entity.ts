import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  BeforeInsert,
  BeforeUpdate,
  OneToMany,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from './role.entity';
import { UserRole } from './user-role.entity';

@Entity('users')
@Index('idx_users_username', ['username'], { unique: true })
@Index('idx_users_email', ['email'], { unique: true })
@Index('idx_users_status', ['status'])
export class User {
  @ApiProperty({ description: '鐢ㄦ埛ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: '鐢ㄦ埛鍚�', maxLength: 50, example: 'john_doe' })
  @Column({ length: 50, unique: true })
  username: string;

  @ApiProperty({ description: '閭', maxLength: 100, example: 'john@example.com' })
  @Column({ length: 100, unique: true })
  email: string;

  @ApiProperty({ description: '鎵嬫満鍙�', maxLength: 20, nullable: true, example: '+8613800138000' })
  @Column({ length: 20, nullable: true })
  phone: string;

  @Exclude()
  @Column({ length: 100 })
  password: string;

  @ApiProperty({ description: '鐪熷疄濮撳悕', maxLength: 50, nullable: true, example: '寮犱笁' })
  @Column({ name: 'real_name', length: 50, nullable: true })
  realName: string;

  @ApiProperty({ description: '澶村儚URL', nullable: true, example: 'https://example.com/avatar.jpg' })
  @Column({ name: 'avatar_url', nullable: true })
  avatarUrl: string;

  @ApiProperty({ description: '鐢ㄦ埛鐘舵€�', enum: ['active', 'inactive', 'locked', 'deleted'], example: 'active' })
  @Column({
    type: 'enum',
    enum: ['active', 'inactive', 'locked', 'deleted'],
    default: 'active',
  })
  status: 'active' | 'inactive' | 'locked' | 'deleted';

  @ApiProperty({ description: '鏈€鍚庣櫥褰曟椂闂�', nullable: true, example: '2024-01-01T00:00:00.000Z' })
  @Column({ name: 'last_login_at', type: 'timestamptz', nullable: true })
  lastLoginAt: Date;

  @ApiProperty({ description: '鏈€鍚庣櫥褰旾P', nullable: true, example: '192.168.1.1' })
  @Column({ name: 'last_login_ip', length: 45, nullable: true })
  lastLoginIp: string;

  @ApiProperty({ description: '鐧诲綍澶辫触娆℃暟', example: 0 })
  @Column({ name: 'failed_login_attempts', default: 0 })
  failedLoginAttempts: number;

  @ApiProperty({ description: '璐︽埛閿佸畾鏃堕棿', nullable: true })
  @Column({ name: 'locked_until', type: 'timestamptz', nullable: true })
  lockedUntil: Date;

  @ApiProperty({ description: '瀵嗙爜鏈€鍚庝慨鏀规椂闂�', example: '2024-01-01T00:00:00.000Z' })
  @Column({ name: 'password_changed_at', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  passwordChangedAt: Date;

  @ApiProperty({ description: '澶氬洜绱犺璇佸惎鐢�', example: false })
  @Column({ name: 'mfa_enabled', default: false })
  mfaEnabled: boolean;

  @ApiProperty({ description: 'MFA瀵嗛挜', nullable: true })
  @Column({ name: 'mfa_secret', nullable: true })
  @Exclude()
  mfaSecret: string;

  @ApiProperty({ description: '鍒涘缓鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ApiProperty({ description: '鍒犻櫎鏃堕棿', nullable: true })
  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  @ApiProperty({ description: '鐢ㄦ埛瑙掕壊鍏崇郴' })
  @OneToMany(() => UserRole, userRole => userRole.user)
  userRoles: UserRole[];

  @ApiProperty({ description: '瑙掕壊鍒楄〃' })
  roles: Role[];

  @BeforeInsert()
  @BeforeUpdate()
  normalizeFields() {
    if (this.email) {
      this.email = this.email.toLowerCase().trim();
    }
    if (this.username) {
      this.username = this.username.toLowerCase().trim();
    }
  }

  isLocked(): boolean {
    if (!this.lockedUntil) return false;
    return this.lockedUntil > new Date();
  }

  isPasswordExpired(): boolean {
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    return this.passwordChangedAt < ninetyDaysAgo;
  }

  resetFailedLoginAttempts() {
    this.failedLoginAttempts = 0;
    this.lockedUntil = null;
  }

  incrementFailedLoginAttempts() {
    this.failedLoginAttempts += 1;
    
    if (this.failedLoginAttempts >= 5) {
      const lockTime = new Date();
      lockTime.setMinutes(lockTime.getMinutes() + 15);
      this.lockedUntil = lockTime;
    }
  }

  updateLoginInfo(ip: string) {
    this.lastLoginAt = new Date();
    this.lastLoginIp = ip;
    this.resetFailedLoginAttempts();
  }
}