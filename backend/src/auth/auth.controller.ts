import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  HttpException,
  Req,
  Query,
  BadRequestException,
  UnauthorizedException,
  Patch,
} from '@nestjs/common';
import { TokenService, CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { CredentialsService } from './credentials.service.js';
import { UsersService, type User, type UserSummary, type LoginActivity } from './users.service.js';
import { AdminPolicy } from './admin.policy.js';


@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Req() req: { headers: Record<string, string | undefined> },
    @Body() body: { email: string; password: string },
  ): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash'> }> {
    const user = await this.credentials.verify(body.email.trim().toLowerCase(), body.password);
    if (!user) {
      throw new HttpException('Invalid email or password', HttpStatus.UNAUTHORIZED);
    }

    const { accessToken, refreshToken } = await this.tokens.issue(String(user.id), {
      method: 'password',
    });

    // Log login activity
    const ipAddress = req.headers['x-forwarded-for']?.split(',')[0]?.trim()
      || req.headers['x-real-ip']
      || 'unknown';
    const userAgent = req.headers['user-agent'] || 'unknown';
    await this.users.logLoginActivity(user.id, ipAddress, userAgent);

    return {
      accessToken,
      refreshToken,
      user: this.toPublicUser(user),
    };
  }

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(
    @Body() body: {
      username?: string;
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone: string;
      idNumber: string;
      emergencyContact: string;
    },
  ): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash'> }> {
    const email = body.email.trim().toLowerCase();
    if (
      !body.firstName?.trim() || !body.lastName?.trim() || !body.phone?.trim() ||
      !body.idNumber?.trim() || !body.emergencyContact?.trim() || !body.password
    ) {
      throw new BadRequestException(
        'Name, phone, passport or ID, emergency contact, and password are required',
      );
    }

    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new HttpException('Email already registered', HttpStatus.CONFLICT);
    }

    const username = body.username?.trim() || email.split('@')[0];
    const user = await this.users.createCustomer(
      username,
      email,
      body.password,
      body.firstName.trim(),
      body.lastName.trim(),
      body.phone.trim(),
      body.idNumber.trim(),
      body.emergencyContact.trim(),
    );

    const { accessToken, refreshToken } = await this.tokens.issue(String(user.id), {
      method: 'password',
    });

    return {
      accessToken,
      refreshToken,
      user: this.toPublicUser(user),
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body('refreshToken') refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    return this.tokens.refresh(refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Body('refreshToken') refreshToken: string,
  ): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }

  @Patch('password')
  @Can.Anyone()
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePassword(
    @CurrentUser() user: User | null,
    @Body() body: { currentPassword: string; newPassword: string },
  ): Promise<void> {
    if (!user) throw new UnauthorizedException();
    if (!body.currentPassword || body.newPassword?.length < 8) {
      throw new BadRequestException('Enter your current password and a new password of at least 8 characters');
    }
    const valid = await this.credentials.verify(user.email, body.currentPassword);
    if (!valid) throw new UnauthorizedException('Current password is incorrect');
    await this.users.setPassword(user.id, body.newPassword);
  }

  @Get('me')
  @Can.Anyone()
  @HttpCode(HttpStatus.OK)
  me(@CurrentUser() user: User | null): Omit<User, 'passwordHash'> {
    if (!user) throw new UnauthorizedException();
    return this.toPublicUser(user);
  }

  private toPublicUser(user: User): Omit<User, 'passwordHash'> {
    const { passwordHash: _passwordHash, ...publicUser } = user;
    return publicUser;
  }

  // Admin endpoints
  @Can(AdminPolicy, 'authorize')
  @Post('admin/users')
  @HttpCode(HttpStatus.CREATED)
  async createStaffUser(
    @Body() body: {
      username: string;
      email: string;
      password: string;
      role: 'ADMIN' | 'RECEPTIONIST' | 'HOUSEKEEPING';
    },
  ): Promise<UserSummary> {
    const email = body.email?.trim().toLowerCase();
    const username = body.username?.trim();
    if (!username || !email || !body.password || body.password.length < 8) {
      throw new BadRequestException('Username, valid email, and a password of at least 8 characters are required');
    }
    if (!['ADMIN', 'RECEPTIONIST', 'HOUSEKEEPING'].includes(body.role)) {
      throw new BadRequestException('Choose an admin, receptionist, or housekeeping role');
    }
    if (await this.users.findByEmail(email)) {
      throw new HttpException('Email already registered', HttpStatus.CONFLICT);
    }
    const user = await this.users.create(username, email, body.password, body.role);
    const { passwordHash: _passwordHash, ...summary } = user;
    return summary;
  }

  @Can(AdminPolicy, 'authorize')
  @Get('admin/users')
  @HttpCode(HttpStatus.OK)
  async getUsers(
    @Query('limit') limit = 50,
    @Query('offset') offset = 0,
  ): Promise<UserSummary[]> {
    return this.users.getAllUsers();
  }

  @Can(AdminPolicy, 'authorize')
  @Get('admin/login-activities')
  @HttpCode(HttpStatus.OK)
  async getLoginActivities(
    @Query('limit') limit = 100,
    @Query('offset') offset = 0,
  ): Promise<LoginActivity[]> {
    return this.users.getLoginActivities(Number(limit), Number(offset));
  }

  @Can(AdminPolicy, 'authorize')
  @Get('admin/stats')
  @HttpCode(HttpStatus.OK)
  async getStats(): Promise<{
    userCount: number;
    loginActivityCount: number;
  }> {
    const [userCount, loginActivityCount] = await Promise.all([
      this.users.getUserCount(),
      this.users.getLoginActivityCount(),
    ]);
    return { userCount, loginActivityCount };
  }
}