import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { AddUserToTenantDto } from '../dto';
import { UserResponseDto } from '../../users/dto';
import { TenantsService } from '../services/tenants.service';
import { CreateTenantDto, UpdateTenantDto, TenantResponseDto } from '../dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Roles, RolesGuard } from 'src/common';
import { UserRole } from 'src/modules/users/entities/user.entity';

@ApiTags('Tenants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new tenant (organization)' })
  @ApiResponse({
    status: 201,
    description: 'Tenant created',
    type: TenantResponseDto,
  })
  @ApiResponse({ status: 409, description: 'Tenant name already exists' })
  async create(
    @Body() createTenantDto: CreateTenantDto,
    @CurrentUser('id') userId: string,
  ): Promise<TenantResponseDto> {
    const tenant = await this.tenantsService.create(createTenantDto, userId);

    return plainToInstance(TenantResponseDto, tenant, {
      excludeExtraneousValues: true,
    });
  }

  @Get()
  @ApiOperation({ summary: 'Get all tenants (admin only in real app)' })
  @ApiResponse({ status: 200, description: 'List of tenants' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ): Promise<{ data: TenantResponseDto[]; total: number }> {
    const { data, total } = await this.tenantsService.findAll(+page, +limit);

    return {
      data: plainToInstance(TenantResponseDto, data, {
        excludeExtraneousValues: true,
      }),
      total,
    };
  }

  @Get('my-tenants')
  @ApiOperation({ summary: 'Get tenants owned by current user' })
  @ApiResponse({ status: 200, description: 'List of owned tenants' })
  async findMyTenants(
    @CurrentUser('id') userId: string,
  ): Promise<TenantResponseDto[]> {
    const tenants = await this.tenantsService.findByOwnerId(userId);

    return plainToInstance(TenantResponseDto, tenants, {
      excludeExtraneousValues: true,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get tenant by ID' })
  @ApiResponse({
    status: 200,
    description: 'Tenant found',
    type: TenantResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<TenantResponseDto> {
    const tenant = await this.tenantsService.findById(id);

    return plainToInstance(TenantResponseDto, tenant, {
      excludeExtraneousValues: true,
    });
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get tenant by slug' })
  @ApiResponse({
    status: 200,
    description: 'Tenant found',
    type: TenantResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async findBySlug(@Param('slug') slug: string): Promise<TenantResponseDto> {
    const tenant = await this.tenantsService.findBySlug(slug);

    return plainToInstance(TenantResponseDto, tenant, {
      excludeExtraneousValues: true,
    });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update tenant' })
  @ApiResponse({
    status: 200,
    description: 'Tenant updated',
    type: TenantResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateTenantDto: UpdateTenantDto,
  ): Promise<TenantResponseDto> {
    const tenant = await this.tenantsService.update(id, updateTenantDto);

    return plainToInstance(TenantResponseDto, tenant, {
      excludeExtraneousValues: true,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete tenant' })
  @ApiResponse({ status: 204, description: 'Tenant deleted' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.tenantsService.remove(id);
  }

  @Post(':id/users')
  @Roles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add user to tenant' })
  @ApiResponse({ status: 201, description: 'User added to tenant' })
  @ApiResponse({ status: 404, description: 'Tenant or user not found' })
  @ApiResponse({ status: 409, description: 'User already belongs to a tenant' })
  async addUserToTenant(
    @Param('id', ParseUUIDPipe) tenantId: string,
    @Body() addUserDto: AddUserToTenantDto,
  ): Promise<UserResponseDto> {
    const user = await this.tenantsService.addUserToTenant(
      tenantId,
      addUserDto.userId,
      addUserDto.role,
    );

    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  @Delete(':id/users/:userId')
  @Roles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove user from tenant' })
  @ApiResponse({ status: 204, description: 'User removed from tenant' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async removeUserFromTenant(
    @Param('id', ParseUUIDPipe) tenantId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    await this.tenantsService.removeUserFromTenant(userId);
  }

  @Get(':id/users')
  @Roles(UserRole.SUPER_ADMIN, UserRole.OWNER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get all users in tenant' })
  @ApiResponse({ status: 200, description: 'List of tenant users' })
  async getTenantUsers(
    @Param('id', ParseUUIDPipe) tenantId: string,
  ): Promise<UserResponseDto[]> {
    const users = await this.tenantsService.getTenantUsers(tenantId);

    return plainToInstance(UserResponseDto, users, {
      excludeExtraneousValues: true,
    });
  }

  @Get(':id/limits')
  @ApiOperation({ summary: 'Get tenant usage and limits' })
  @ApiResponse({ status: 200, description: 'Tenant limits' })
  async getTenantLimits(
    @Param('id', ParseUUIDPipe) tenantId: string,
  ): Promise<{ currentUsers: number; maxUsers: number; plan: string }> {
    return await this.tenantsService.getTenantLimits(tenantId);
  }

  @Get(':id/plan')
  @ApiOperation({ summary: 'Get tenant current plan details' })
  @ApiResponse({ status: 200, description: 'Plan details' })
  async getTenantPlan(@Param('id', ParseUUIDPipe) tenantId: string): Promise<{
    plan: string;
    currentUsers: number;
    maxUsers: number;
    canAddUsers: boolean;
  }> {
    return await this.tenantsService.getTenantPlanDetails(tenantId);
  }
}
