import { Inject, Injectable, Logger } from '@nestjs/common';
import { getConnectionToken, InjectModel } from '@nestjs/sequelize';
import type { ModelStatic, Sequelize } from 'sequelize';
import { QueryTypes } from 'sequelize';

import { AdminUser, PublicAdminUser, toPublicAdminUser, UserRole, UserStatus } from './models/admin-user.model.js';

/** A user row with the credentials in it: for the login check only. */
export interface LoginUserRow {
  userId: number;
  accountName: string;
  realName: string;
  mobile: string;
  role: UserRole;
  passwd: string;
  passwdSalt: string;
}
import { makeSalt, encryptPassword } from '../../utils/cryptogram.js';

/** The body findOne returns: a code, a message and the user when there is one. */
export interface FindOneUserResult {
  code: number;
  data?: { user: PublicAdminUser };
  msg: string;
}

/** The body register expects. */
export interface RegisterRequest {
  accountName?: string;
  realName?: string;
  password?: string;
  repassword?: string;
  mobile?: string;
}

/** The body register returns. */
export interface RegisterResult {
  code: number;
  msg: string;
}

/**
 * MySQL's duplicate-entry error (ER_DUP_ENTRY / 1062): the account name is
 * already taken. The driver error can sit a few levels down in the chain.
 */
function isDuplicateEntry(error: unknown): boolean {
  let current = error as
    | { code?: string; errno?: number; cause?: unknown; parent?: unknown; original?: unknown }
    | undefined;
  for (let depth = 0; current && depth < 5; depth++) {
    if (current.code === 'ER_DUP_ENTRY' || current.errno === 1062) return true;
    current = (current.cause ?? current.parent ?? current.original) as typeof current;
  }
  return false;
}

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectModel(AdminUser) private readonly adminUser: ModelStatic<AdminUser>,
    @Inject(getConnectionToken()) private readonly sequelize: Sequelize,
  ) {}

  /** The user with this account name, or a '查无此人' body. */
  async findOne(username: string): Promise<FindOneUserResult> {
    const sql = `
      SELECT
        user_id AS userId,
        account_name AS accountName,
        real_name AS realName,
        mobile,
        role,
        user_status AS userStatus,
        create_time AS createTime,
        update_time AS updateTime
      FROM
        admin_user
      WHERE
        account_name = :username
      LIMIT 1
    `; // 一段平淡无奇的 SQL 查询语句
    try {
      const res = await this.sequelize.query<PublicAdminUser>(sql, {
        type: QueryTypes.SELECT, // 查询方式
        // The account name is bound as a parameter, never pasted into the SQL.
        replacements: { username },
        // No `logging` here: the connection logs the SQL when DATABASE_LOGGING is on.
      });
      const user = res[0]; // 查出来的结果是一个数组，我们只取第一个。
      if (user) {
        return {
          code: 200, // 返回状态码，可自定义
          data: {
            user,
          },
          msg: 'Success',
        };
      } else {
        return {
          code: 600,
          msg: '查无此人',
        };
      }
    } catch (error) {
      // The details go to the log, not to the caller.
      this.logger.error(
        `findOne failed for '${username}'`,
        error instanceof Error ? error.stack : String(error),
      );
      return {
        code: 503,
        msg: 'Service error',
      };
    }
  }

  /** Every active user, newest first. */
  async findAll(): Promise<PublicAdminUser[]> {
    const users = await this.adminUser.findAll({
      where: { userStatus: UserStatus.Active },
      order: [['userId', 'DESC']],
    });
    return users.map(toPublicAdminUser);
  }

  /**
   * The row behind a login, with the credentials in it.
   *
   * findOne() is the public view and leaves the password out on purpose, so
   * the login check reads the row itself. Only an active user can log in.
   */
  async findOneForLogin(accountName: string): Promise<LoginUserRow | null> {
    const sql = `
      SELECT
        user_id AS userId,
        account_name AS accountName,
        real_name AS realName,
        mobile,
        role,
        passwd,
        passwd_salt AS passwdSalt
      FROM
        admin_user
      WHERE
        account_name = :accountName
        AND user_status = 1
      LIMIT 1
    `;
    const res = await this.sequelize.query<LoginUserRow>(sql, {
      type: QueryTypes.SELECT,
      replacements: { accountName },
    });
    return res[0] ?? null;
  }


  /**
   * 注册
   * @param requestBody 请求体
   */
  async register(requestBody: RegisterRequest): Promise<RegisterResult> {
    const { accountName, realName, password, repassword, mobile } = requestBody;

    if (
      typeof accountName !== 'string' ||
      accountName.trim() === '' ||
      typeof realName !== 'string' ||
      realName.trim() === '' ||
      typeof password !== 'string' ||
      password === ''
    ) {
      return {
        code: 400,
        msg: '账号、姓名和密码不能为空',
      };
    }
    if (password !== repassword) {
      return {
        code: 400,
        msg: '两次密码输入不一致',
      };
    }
    const salt = makeSalt(); // 制作密码盐
    const hashPwd = encryptPassword(password, salt); // 加密密码
    const registerSQL = `
      INSERT INTO admin_user
        (account_name, real_name, passwd, passwd_salt, mobile, user_status, role, create_by)
      VALUES
        (:accountName, :realName, :passwd, :passwdSalt, :mobile, 1, 3, 0)
    `;
    try {
      await this.sequelize.query(registerSQL, {
        type: QueryTypes.INSERT,
        // Every value is bound as a parameter, never pasted into the SQL.
        replacements: {
          accountName: accountName.trim(),
          realName: realName.trim(),
          passwd: hashPwd,
          passwdSalt: salt,
          mobile: typeof mobile === 'string' && mobile.trim() !== '' ? mobile.trim() : '0',
        },
      });
      return {
        code: 200,
        msg: 'Success',
      };
    } catch (error) {
      // The unique index on account_name is what actually stops a duplicate:
      // checking first would let two concurrent requests both pass the check.
      if (isDuplicateEntry(error)) {
        return {
          code: 400,
          msg: '用户已存在',
        };
      }
      this.logger.error('register failed', error instanceof Error ? error.stack : String(error));
      return {
        code: 503,
        msg: 'Service error',
      };
    }
  }
}
