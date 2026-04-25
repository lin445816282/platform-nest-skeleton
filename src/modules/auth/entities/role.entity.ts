import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Permission } from './permission.entity';
import { UserRole } from './user-role.entity';
import { RolePermission } from './role-permission.entity';

@Entity('roles')
@Index('idx_roles_name', ['name'], { unique: true })
@Index('idx_roles_code', ['code'], { unique: true })
export class Role {
  @ApiProperty({ description: '瑙掕壊ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: '瑙掕壊鍚嶇О', maxLength: 50, example: '绠＄悊鍛�' })
  @Column({ length: 50, unique: true })
  name: string;

  @ApiProperty({ description: '瑙掕壊浠ｇ爜', maxLength: 50, example: 'admin' })
  @Column({ length: 50, unique: true })
  code: string;

  @ApiProperty({ description: '瑙掕壊鎻忚堪', nullable: true, example: '绯荤粺绠＄悊鍛橈紝鎷ユ湁鎵€鏈夋潈闄�' })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ description: '鏄惁绯荤粺鍐呯疆瑙掕壊', example: false })
  @Column({ name: 'is_system', default: false })
  isSystem: boolean;

  @ApiProperty({ description: '瑙掕壊鐘舵€�', enum: ['active', 'inactive'], example: 'active' })
  @Column({
    type: 'enum',
    enum: ['active', 'inactive'],
    default: 'active',
  })
  status: 'active' | 'inactive';

  @ApiProperty({ description: '鎺掑簭鏉冮噸', example: 0 })
  @Column({ default: 0 })
  weight: number;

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
  @OneToMany(() => UserRole, userRole => userRole.role)
  userRoles: UserRole[];

  @ApiProperty({ description: '瑙掕壊鏉冮檺鍏崇郴' })
  @OneToMany(() => RolePermission, rolePermission => rolePermission.role)
  rolePermissions: RolePermission[];

  @ApiProperty({ description: '鏉冮檺鍒楄〃' })
  permissions: Permission[];
}