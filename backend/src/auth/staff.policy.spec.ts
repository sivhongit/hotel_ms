import { beforeEach, describe, expect, it } from '@jest/globals';
import { StaffPolicy } from './staff.policy.js';
import { HousekeepingPolicy } from './housekeeping.policy.js';
import type { User } from './users.service.js';

describe('role policies', () => {
  let staffPolicy: StaffPolicy;
  let housekeepingPolicy: HousekeepingPolicy;

  beforeEach(() => {
    staffPolicy = new StaffPolicy();
    housekeepingPolicy = new HousekeepingPolicy();
  });

  const userWithRole = (role: User['role']): User => ({
    id: 1,
    username: 'test',
    email: 'test@example.com',
    passwordHash: 'not-used',
    role,
  });

  it('limits front-desk operations to administrators and receptionists', async () => {
    await expect(staffPolicy.authorize(userWithRole('ADMIN'))).resolves.toBe(true);
    await expect(staffPolicy.authorize(userWithRole('RECEPTIONIST'))).resolves.toBe(true);
    await expect(staffPolicy.authorize(userWithRole('HOUSEKEEPING'))).resolves.toBe(false);
    await expect(staffPolicy.authorize(userWithRole('GUEST'))).resolves.toBe(false);
  });

  it('allows housekeeping work for administrators and housekeeping accounts', async () => {
    await expect(housekeepingPolicy.authorize(userWithRole('ADMIN'))).resolves.toBe(true);
    await expect(housekeepingPolicy.authorize(userWithRole('HOUSEKEEPING'))).resolves.toBe(true);
    await expect(housekeepingPolicy.authorize(userWithRole('RECEPTIONIST'))).resolves.toBe(false);
    await expect(housekeepingPolicy.authorize(userWithRole('GUEST'))).resolves.toBe(false);
  });
});
