import { Injectable } from '@nestjs/common';
import { Policy } from '@nestjs/authorization';
import type { User } from './users.service.js';

@Injectable()
@Policy()
export class HousekeepingPolicy {
  async authorize(user: User | null): Promise<boolean> {
    return user?.role === 'ADMIN' || user?.role === 'HOUSEKEEPING';
  }
}
