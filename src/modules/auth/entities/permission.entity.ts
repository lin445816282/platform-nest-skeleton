import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  OneToMany,
  Tree,
  TreeChildren,
  TreeParent,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { RolePermission } from './role-permission.entity';

@Entity('permissions')
@Tree('closure-table')
@Index('idx_permissions_code', ['code'], { unique: true })
export class Permission {
  @ApiProperty({ description: '鏉冮檺ID', example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: '鏉冮檺鍚嶇О', maxLength: 50, example: '鐢ㄦ埛绠＄悊' })
  @Column({ length: 50 })
  name: string;

  @ApiProperty({ description: '鏉冮檺浠ｇ爜', maxLength: 100, example: 'user:manage' })
  @Column({ length: 100, unique: true })
  code: string;

  @ApiProperty({ description: '鏉冮檺绫诲瀷', enum: ['menu', 'button', 'api', 'data'], example: 'api' })
  @Column({
    type: 'enum',
    enum: ['menu', 'button', 'api', 'data'],
    default: 'api',
  })
  type: 'menu' | 'button' | 'api' | 'data';

  @ApiProperty({ description: '鏉冮檺璺緞', nullable: true, example: '/api/v1/users' })
  @Column({ nullable: true })
  path: string;

  @ApiProperty({ description: 'HTTP鏂规硶', nullable: true, example: 'GET,POST,PUT,DELETE' })
  @Column({ name: 'http_method', nullable: true })
  httpMethod: string;

  @ApiProperty({ description: '鍥炬爣', nullable: true, example: 'UserOutlined' })
  @Column({ nullable: true })
  icon: string;

  @ApiProperty({ description: '鎺掑簭鏉冮噸', example: 0 })
  @Column({ default: 0 })
  weight: number;

  @ApiProperty({ description: '鏄惁闅愯棌', example: false })
  @Column({ default: false })
  hidden: boolean;

  @ApiProperty({ description: '鏉冮檺鐘舵€�', enum: ['active', 'inactive'], example: 'active' })
  @Column({
    type: 'enum',
    enum: ['active', 'inactive'],
    default: 'active',
  })
  status: 'active' | 'inactive';

  @ApiProperty({ description: '鍒涘缓鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ApiProperty({ description: '鏇存柊鏃堕棿', example: '2024-01-01T00:00:00.000Z' })
  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @ApiProperty({ description: '鍒犻櫎鏃堕棿', nullable: true })
  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt: Date;

  @ApiProperty({ description: '瀛愭潈闄�' })
  @TreeChildren()
  children: Permission[];

  @ApiProperty({ description: '鐖舵潈闄�' })
  @TreeParent()
  parent: Permission;

  @ApiProperty({ description: '瑙掕壊鏉冮檺鍏崇郴' })
  @OneToMany(() => RolePermission, rolePermission => rolePermission.permission)
  rolePermissions: RolePermission[];

  matchesRequest(method: string, path: string): boolean {
    if (!this.path || !this.httpMethod) return false;
    
    const methods = this.httpMethod.split(',').map(m => m.trim().toUpperCase());
    if (!methods.includes(method.toUpperCase())) return false;
    
    const permissionPath = this.path.replace(/\/\*$/, '.*');
    const regex = new RegExp(`^${permissionPath}$`);
    return regex.test(path);
  }

  toTree(): any {
    return {
      id: this.id,
      name: this.name,
      code: this.code,
      type: this.type,
      path: this.path,
      httpMethod: this.httpMethod,
      icon: this.icon,
      weight: this.weight,
      hidden: this.hidden,
      status: this.status,
      children: this.children?.map(child => child.toTree()) || [],
    };
  }
}