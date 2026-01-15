import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PLAN_USER_LIMITS } from '../../billing/constants/plan-limits';
import { Tenant } from '../entities/tenant.entity';
import { CreateTenantDto, UpdateTenantDto } from '../dto';
import { User, UserRole } from '../../users/entities/user.entity';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Generate URL-friendly slug from name
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  /**
   * Ensure slug is unique
   */
  private async ensureUniqueSlug(slug: string): Promise<string> {
    let uniqueSlug = slug;
    let counter = 1;

    while (
      await this.tenantRepository.findOne({ where: { slug: uniqueSlug } })
    ) {
      counter++;
      uniqueSlug = `${slug}-${counter}`;
    }

    return uniqueSlug;
  }

  async create(
    createTenantDto: CreateTenantDto,
    ownerId: string,
  ): Promise<Tenant> {
    const existingByName = await this.tenantRepository.findOne({
      where: { name: createTenantDto.name },
    });

    if (existingByName) {
      throw new ConflictException('Tenant with this name already exists');
    }

    let slug = createTenantDto.slug || this.generateSlug(createTenantDto.name);
    slug = await this.ensureUniqueSlug(slug);

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 14);

    const tenant = this.tenantRepository.create({
      ...createTenantDto,
      slug,
      ownerId,
      trialEndsAt,
    });

    const savedTenant = await this.tenantRepository.save(tenant);

    // Automatically add owner to tenant with OWNER role
    await this.userRepository.update(ownerId, {
      tenantId: savedTenant.id,
      role: UserRole.OWNER,
    });

    return savedTenant;
  }

  async findAll(
    page = 1,
    limit = 10,
  ): Promise<{ data: Tenant[]; total: number }> {
    const [data, total] = await this.tenantRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data, total };
  }

  async findById(id: string): Promise<Tenant> {
    const tenant = await this.tenantRepository.findOne({ where: { id } });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async findBySlug(slug: string): Promise<Tenant> {
    const tenant = await this.tenantRepository.findOne({ where: { slug } });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return tenant;
  }

  async findByOwnerId(ownerId: string): Promise<Tenant[]> {
    return await this.tenantRepository.find({ where: { ownerId } });
  }

  async update(id: string, updateTenantDto: UpdateTenantDto): Promise<Tenant> {
    const tenant = await this.findById(id);

    if (updateTenantDto.name && updateTenantDto.name !== tenant.name) {
      const existingByName = await this.tenantRepository.findOne({
        where: { name: updateTenantDto.name },
      });

      if (existingByName) {
        throw new ConflictException('Tenant with this name already exists');
      }
    }

    Object.assign(tenant, updateTenantDto);
    return await this.tenantRepository.save(tenant);
  }

  async remove(id: string): Promise<void> {
    const tenant = await this.findById(id);
    await this.tenantRepository.softRemove(tenant);
  }

  /**
   * Add a user to a tenant (with limit check)
   */
  async addUserToTenant(
    tenantId: string,
    userId: string,
    role: UserRole = UserRole.MEMBER,
  ): Promise<User> {
    const tenant = await this.findById(tenantId);

    // Check user limit
    const currentUsers = await this.userRepository.count({
      where: { tenantId },
    });

    const userLimit = PLAN_USER_LIMITS[tenant.plan];

    if (currentUsers >= userLimit) {
      throw new ConflictException(
        `User limit reached (${userLimit}). Please upgrade your plan to add more users.`,
      );
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.tenantId) {
      throw new ConflictException('User already belongs to a tenant');
    }

    user.tenantId = tenantId;
    user.role = role;

    return await this.userRepository.save(user);
  }

  /**
   * Remove a user from a tenant
   */
  async removeUserFromTenant(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.tenantId = null;
    user.role = UserRole.MEMBER;

    return await this.userRepository.save(user);
  }

  /**
   * Get all users in a tenant
   */
  async getTenantUsers(tenantId: string): Promise<User[]> {
    await this.findById(tenantId);

    return await this.userRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
    });
  }
  async getTenantLimits(tenantId: string): Promise<{
    currentUsers: number;
    maxUsers: number;
    plan: string;
  }> {
    const tenant = await this.findById(tenantId);

    const currentUsers = await this.userRepository.count({
      where: { tenantId },
    });

    const maxUsers = PLAN_USER_LIMITS[tenant.plan];

    return {
      currentUsers,
      maxUsers,
      plan: tenant.plan,
    };
  }

  /**
   * Get tenant plan details
   */
  async getTenantPlanDetails(tenantId: string): Promise<{
    plan: string;
    currentUsers: number;
    maxUsers: number;
    canAddUsers: boolean;
  }> {
    const tenant = await this.findById(tenantId);

    const currentUsers = await this.userRepository.count({
      where: { tenantId },
    });

    const maxUsers = PLAN_USER_LIMITS[tenant.plan];

    return {
      plan: tenant.plan,
      currentUsers,
      maxUsers,
      canAddUsers: currentUsers < maxUsers,
    };
  }
}
