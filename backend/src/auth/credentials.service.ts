import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService, User } from './users.service.js';

@Injectable()
export class CredentialsService {
  constructor(private readonly users: UsersService) {}

  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.users.findByEmail(email);
    if (!found) {
      return null;
    }
    const valid = await bcrypt.compare(password, found.passwordHash);
    return valid ? found : null;
  }
}