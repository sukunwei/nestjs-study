import { BadRequestException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { getConnectionToken, InjectModel } from '@nestjs/sequelize';
import type { ModelStatic, Sequelize } from 'sequelize';
import { QueryTypes } from 'sequelize';

import {
  CreateCommodityDTO,
  DeleteCommodityDTO,
  FindOneCommodityDTO,
  QueryCommodityListDTO,
  UpdateCommodityDTO,
} from './commodity.dto.js';
import { Commodity } from './models/commodity.model.js';

/** A row of the commodity table, as the API returns it. */
export interface CommodityItem {
  id: number;
  columnId: number;
  name: string;
  description: string;
  marketPrice: number;
  saleMoney: number;
  createBy: string;
  createTime: string;
  updateBy: string;
  updateTime: string;
}

export interface CommodityListResult {
  code: number;
  data: {
    commodityList: CommodityItem[];
    total: number;
  };
  msg: string;
}

@Injectable()
export class CommodityService {
  private readonly logger = new Logger(CommodityService.name);

  constructor(
    @InjectModel(Commodity) private readonly commodity: ModelStatic<Commodity>,
    @Inject(getConnectionToken()) private readonly sequelize: Sequelize,
  ) {}

  /**
   * 查询商品列表
   * @param body 查询条件
   */
  async queryCommodityList(body: QueryCommodityListDTO): Promise<CommodityListResult> {
    const { pageIndex = 1, pageSize = 10, keywords = '' } = body;
    // 分页查询条件
    const currentIndex = Math.max((pageIndex - 1) * pageSize, 0);

    const listSQL = `
      SELECT
        id,
        ccolumn_id AS columnId,
        commodity_name AS name,
        commodity_desc AS description,
        market_price AS marketPrice,
        sale_money AS saleMoney,
        c_by AS createBy,
        DATE_FORMAT(c_time, '%Y-%m-%d %H:%i:%s') AS createTime,
        u_by AS updateBy,
        DATE_FORMAT(u_time, '%Y-%m-%d %H:%i:%s') AS updateTime
      FROM
        commodity
      WHERE
        commodity_name LIKE :keywords
      ORDER BY
        id DESC
      LIMIT :offset, :limit
    `;
    const rows = await this.sequelize.query<CommodityItem>(listSQL, {
      type: QueryTypes.SELECT,
      // Every value is bound as a parameter, never pasted into the SQL.
      replacements: {
        keywords: `%${keywords}%`,
        offset: currentIndex,
        limit: pageSize,
      },
    });

    // 统计数据条数
    const countSQL = `
      SELECT
        COUNT(*) AS total
      FROM
        commodity
      WHERE
        commodity_name LIKE :keywords
    `;
    const countRows = await this.sequelize.query<{ total: number }>(countSQL, {
      type: QueryTypes.SELECT,
      replacements: { keywords: `%${keywords}%` },
    });

    return {
      code: 200,
      data: {
        commodityList: rows.map(toCommodityItem),
        total: Number(countRows[0]?.total ?? 0),
      },
      msg: 'Success',
    };
  }

  /**
   * 查询单个商品
   * @param body 商品 ID
   */
  async findOneCommodity(body: FindOneCommodityDTO) {
    const { id } = body;
    const findOneSQL = `
      SELECT
        id,
        ccolumn_id AS columnId,
        commodity_name AS name,
        commodity_desc AS description,
        market_price AS marketPrice,
        sale_money AS saleMoney,
        c_by AS createBy,
        DATE_FORMAT(c_time, '%Y-%m-%d %H:%i:%s') AS createTime,
        u_by AS updateBy,
        DATE_FORMAT(u_time, '%Y-%m-%d %H:%i:%s') AS updateTime
      FROM
        commodity
      WHERE
        id = :id
    `;
    const rows = await this.sequelize.query<CommodityItem>(findOneSQL, {
      type: QueryTypes.SELECT,
      replacements: { id },
    });
    const commodity = rows[0];
    if (!commodity) {
      throw new NotFoundException(`商品 '${id}' 不存在`);
    }

    return {
      code: 200,
      data: {
        commodity: toCommodityItem(commodity),
      },
      msg: 'Success',
    };
  }

  /**
   * 创建商品
   * @param body 商品
   * @param username 操作人
   */
  async createCommodity(body: CreateCommodityDTO, username: string) {
    const { columnId, name, description = '', marketPrice = 0, saleMoney = 0 } = body;
    const createSQL = `
      INSERT INTO commodity
        (ccolumn_id, commodity_name, commodity_desc, market_price, sale_money, c_by)
      VALUES
        (:columnId, :name, :description, :marketPrice, :saleMoney, :username)
    `;
    await this.sequelize.query(createSQL, {
      type: QueryTypes.INSERT,
      replacements: { columnId, name, description, marketPrice, saleMoney, username },
    });
    return {
      code: 200,
      msg: 'Success',
    };
  }

  /**
   * 修改商品：只改客户端送来的字段
   * @param body 商品
   * @param username 操作人
   */
  async updateCommodity(body: UpdateCommodityDTO, username: string) {
    const { id, columnId, name, description, saleMoney, marketPrice } = body;

    const sets: string[] = [];
    const replacements: Record<string, unknown> = { id, username };
    const columns: Record<string, string | undefined> = {
      ccolumn_id: columnId === undefined ? undefined : String(columnId),
      commodity_name: name,
      commodity_desc: description,
      sale_money: saleMoney === undefined ? undefined : String(saleMoney),
      market_price: marketPrice === undefined ? undefined : String(marketPrice),
    };
    for (const [column, value] of Object.entries(columns)) {
      if (value === undefined) continue;
      sets.push(`${column} = :${column}`);
      replacements[column] = value;
    }
    if (sets.length === 0) {
      throw new BadRequestException('没有需要更新的字段');
    }

    const updateSQL = `
      UPDATE
        commodity
      SET
        ${sets.join(', ')},
        u_by = :username
      WHERE
        id = :id
    `;
    // The transaction commits when the callback returns, and rolls back when
    // it throws.
    await this.sequelize.transaction(async (transaction) => {
      const [result] = await this.sequelize.query(updateSQL, {
        type: QueryTypes.RAW,
        replacements,
        transaction,
      });
      const changed = affectedRows(result);
      if (!changed) {
        // MySQL counts the rows it changed, not the rows it matched: an update
        // that sets the same values counts zero. Ask the table whether the
        // row is there at all.
        const existing = await this.commodity.findByPk(id, { transaction });
        if (!existing) {
          throw new NotFoundException(`商品 '${id}' 不存在`);
        }
      }
    });

    return {
      code: 200,
      msg: 'Success',
    };
  }

  /**
   * 删除商品
   * @param body 商品
   */
  async deleteCommodity(body: DeleteCommodityDTO) {
    const { id } = body;
    const deleteSQL = `
      DELETE FROM
        commodity
      WHERE
        id = :id
    `;
    const [result] = await this.sequelize.query(deleteSQL, {
      type: QueryTypes.RAW,
      replacements: { id },
    });
    // A delete always changes the row it removes, so zero means the row was
    // not there.
    if (!affectedRows(result)) {
      throw new NotFoundException(`商品 '${id}' 不存在`);
    }
    return {
      code: 200,
      msg: 'Success',
    };
  }
}

/** The number of rows a query changed. */
function affectedRows(result: unknown): number {
  const header = result as { affectedRows?: number } | undefined;
  return Number(header?.affectedRows ?? 0);
}

/** decimal comes back as a string: the API returns a number. */
function toCommodityItem(row: CommodityItem): CommodityItem {
  return {
    ...row,
    marketPrice: Number(row.marketPrice),
    saleMoney: Number(row.saleMoney),
  };
}
