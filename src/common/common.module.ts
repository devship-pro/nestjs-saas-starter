import { Module, Global } from '@nestjs/common';
import { UsersModule } from '../modules/users/users.module';
import { RolesGuard } from './guards/roles.guard';

@Global()
@Module({
  imports: [UsersModule],
  providers: [RolesGuard],
  exports: [RolesGuard],
})
export class CommonModule {}