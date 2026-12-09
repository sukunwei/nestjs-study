import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

/** 用户角色：0-超级管理员 | 1-管理员 | 2-开发&测试&运营 | 3-普通用户（只能查看） */
export enum UserRole {
  SuperAdmin = 0,
  Admin = 1,
  Developer = 2,
  Regular = 3,
}

/** 状态：0-失效 | 1-有效 | 2-删除 */
export enum UserStatus {
  Disabled = 0,
  Active = 1,
  Deleted = 2,
}

@Table({
  tableName: 'admin_user',
  timestamps: false, // create_time / update_time are maintained by the column defaults
  freezeTableName: true,
  indexes: [{ name: 'idx_m', fields: ['mobile'] }],
})
export class AdminUser extends Model<AdminUser> {
  @PrimaryKey
  @Column({ type: DataType.SMALLINT, autoIncrement: true, field: 'user_id' })
  declare userId: number;

  @Column({ type: DataType.STRING(24), allowNull: false, field: 'account_name' })
  declare accountName: string;

  @Column({ type: DataType.STRING(20), allowNull: false, field: 'real_name' })
  declare realName: string;

  @Column({ type: DataType.CHAR(32), allowNull: false, field: 'passwd' })
  declare passwd: string;

  @Column({ type: DataType.CHAR(6), allowNull: false, field: 'passwd_salt' })
  declare passwdSalt: string;

  @Column({ type: DataType.STRING(15), allowNull: false, defaultValue: '0', field: 'mobile' })
  declare mobile: string;

  @Column({ type: DataType.TINYINT, allowNull: false, defaultValue: UserRole.Regular, field: 'role' })
  declare role: UserRole;

  @Column({ type: DataType.TINYINT, allowNull: false, defaultValue: UserStatus.Disabled, field: 'user_status' })
  declare userStatus: UserStatus;

  @Column({ type: DataType.SMALLINT, allowNull: false, field: 'create_by' })
  declare createBy: number;

  @Column({ type: DataType.DATE, allowNull: false, defaultValue: DataType.NOW, field: 'create_time' })
  declare createTime: Date;

  @Column({ type: DataType.SMALLINT, allowNull: false, defaultValue: 0, field: 'update_by' })
  declare updateBy: number;

  @Column({ type: DataType.DATE, allowNull: false, defaultValue: DataType.NOW, field: 'update_time' })
  declare updateTime: Date;
}

/** What the API returns: never the password or the salt. */
export interface PublicAdminUser {
  userId: number;
  accountName: string;
  realName: string;
  mobile: string;
  role: UserRole;
  userStatus: UserStatus;
  createTime: Date;
  updateTime: Date;
}

export function toPublicAdminUser(user: AdminUser): PublicAdminUser {
  return {
    userId: user.userId,
    accountName: user.accountName,
    realName: user.realName,
    mobile: user.mobile,
    role: user.role,
    userStatus: user.userStatus,
    createTime: user.createTime,
    updateTime: user.updateTime,
  };
}
