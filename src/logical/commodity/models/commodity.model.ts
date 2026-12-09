import { Column, DataType, Model, PrimaryKey, Table } from 'sequelize-typescript';

@Table({
  tableName: 'commodity',
  timestamps: false,
  freezeTableName: true,
  indexes: [
    { name: 'idx_ccid', fields: ['ccolumnId'] },
    { name: 'idx_cn', fields: ['commodityName'] },
  ],
})
export class Commodity extends Model<Commodity> {
  @PrimaryKey
  @Column({ type: DataType.INTEGER, autoIncrement: true, field: 'id' })
  declare id: number;

  @Column({ type: DataType.SMALLINT, allowNull: false, field: 'ccolumn_id' })
  declare ccolumnId: number;

  @Column({ type: DataType.STRING(10), allowNull: false, field: 'commodity_name' })
  declare commodityName: string;

  @Column({ type: DataType.STRING(20), allowNull: false, field: 'commodity_desc' })
  declare commodityDesc: string;

  // decimal comes back as a string: the service turns it into a number.
  @Column({ type: DataType.DECIMAL(7, 2), allowNull: false, defaultValue: 0, field: 'market_price' })
  declare marketPrice: string;

  @Column({ type: DataType.DECIMAL(7, 2), allowNull: false, defaultValue: 0, field: 'sale_money' })
  declare saleMoney: string;

  @Column({ type: DataType.STRING(24), allowNull: false, field: 'c_by' })
  declare createBy: string;

  @Column({ type: DataType.DATE, allowNull: false, defaultValue: DataType.NOW, field: 'c_time' })
  declare createTime: Date;

  @Column({ type: DataType.STRING(24), allowNull: false, defaultValue: '0', field: 'u_by' })
  declare updateBy: string;

  @Column({ type: DataType.DATE, allowNull: false, defaultValue: DataType.NOW, field: 'u_time' })
  declare updateTime: Date;
}
