import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { FinanceSpaceType, SpaceRole } from "@prisma/client";
import { compare, hash } from "bcryptjs";
import { PrismaService } from "../database/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }

    const passwordHash = await hash(input.password, 12);
    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          displayName: input.displayName.trim(),
        },
        select: { id: true, email: true, displayName: true, createdAt: true },
      });

      const space = await tx.financeSpace.create({
        data: {
          name: "Mis finanzas",
          type: FinanceSpaceType.PERSONAL,
          ownerId: created.id,
          defaultCurrency: "COP",
        },
      });

      await tx.spaceMember.create({
        data: {
          spaceId: space.id,
          userId: created.id,
          role: SpaceRole.OWNER,
        },
      });

      return created;
    });

    return { user, accessToken: await this.createAccessToken(user.id, user.email) };
  }

  async login(input: LoginDto) {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive || !(await compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException("Email or password is incorrect.");
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
      },
      accessToken: await this.createAccessToken(user.id, user.email),
    };
  }

  async getProfile(userId: string) {
    return this.prisma.user.findFirst({
      where: { id: userId, isActive: true },
      select: { id: true, email: true, displayName: true, createdAt: true },
    });
  }

  private createAccessToken(userId: string, email: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId, email }, { expiresIn: 900 });
  }
}
