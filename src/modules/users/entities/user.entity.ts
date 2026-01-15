import { Tenant } from 'src/modules/tenants/entities/tenant.entity';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

export enum UserRole {
  SUPER_ADMIN = 'super_admin', // Platform owner (you)
  OWNER = 'owner',             // Tenant owner
  ADMIN = 'admin',             // Tenant admin
  MEMBER = 'member',           // Regular member
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PENDING = 'pending',         // Email not verified
  SUSPENDED = 'suspended',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  firstName: string;

  @Column({ length: 100 })
  lastName: string;

  @Index()
  @Column({ unique: true, length: 255 })
  email: string;

  @Column({ select: false }) // Never return password in queries
  password: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.MEMBER,
  })
  role: UserRole;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.PENDING,
  })
  status: UserStatus;

  @Column({ type:'varchar', nullable: true, length: 500 })
  avatar: string | null;

  @Column({ type:'date', nullable: true })
  emailVerifiedAt: Date | null;

  @Column({type:'varchar', nullable: true, select: false })
  refreshToken: string | null;

  @Column({type:'varchar', nullable: true, select: false })
  passwordResetToken: string | null;

  @Column({type:'date', nullable: true })
  passwordResetExpires: Date | null;

  // Tenant relationship (we'll add this later)
  @Column({type:'varchar', nullable: true })
  tenantId: string | null;

  @ManyToOne(()=> Tenant, (tenant) => tenant.users)
  @JoinColumn({name:'tenantId'})
  tenant: Tenant;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn() // Soft delete - never actually delete users
  deletedAt: Date;

  // Virtual property - full name
  get fullName(): string {
    return `${this.firstName} ${this.lastName}`;
  }
}