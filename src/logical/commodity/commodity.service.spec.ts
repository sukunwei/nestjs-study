import { getConnectionToken, getModelToken } from '@nestjs/sequelize';
import { Test, TestingModule } from '@nestjs/testing';

import { CommodityService } from './commodity.service.js';
import { Commodity } from './models/commodity.model.js';

describe('CommodityService', () => {
  let service: CommodityService;
  const query = vi.fn();
  const findAll = vi.fn();
  const findByPk = vi.fn();
  // The transaction callback runs right away, with a fake transaction object.
  const transaction = vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback({}));

  const row = {
    id: 1,
    columnId: 1,
    name: '德玛西亚',
    description: '德玛西亚勇士',
    marketPrice: '999.00',
    saleMoney: '1350.00',
    createBy: 'system',
    createTime: '2026-12-09 00:00:00',
    updateBy: '0',
    updateTime: '2026-12-09 00:00:00',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommodityService,
        { provide: getModelToken(Commodity), useValue: { findAll, findByPk } },
        { provide: getConnectionToken(), useValue: { query, transaction } },
      ],
    }).compile();

    service = module.get<CommodityService>(CommodityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('lists the commodities with a bound keyword', async () => {
    query.mockResolvedValueOnce([row]).mockResolvedValueOnce([{ total: 1 }]);

    const result = await service.queryCommodityList({ keywords: '德玛' });

    const [sql, options] = query.mock.calls[0];
    expect(sql).toContain(':keywords');
    expect(sql).not.toContain('德玛');
    expect(options.replacements).toMatchObject({ keywords: '%德玛%' });
    expect(result.data.commodityList[0].name).toBe('德玛西亚');
    expect(result.data.total).toBe(1);
  });

  it('turns the decimals into numbers', async () => {
    query.mockResolvedValueOnce([row]).mockResolvedValueOnce([{ total: 1 }]);

    const result = await service.queryCommodityList({});

    expect(result.data.commodityList[0].marketPrice).toBe(999);
    expect(result.data.commodityList[0].saleMoney).toBe(1350);
  });

  it('paginates with a bound offset and limit', async () => {
    query.mockResolvedValueOnce([]).mockResolvedValueOnce([{ total: 0 }]);

    await service.queryCommodityList({ pageIndex: 3, pageSize: 5 });

    const [, options] = query.mock.calls[0];
    expect(options.replacements).toMatchObject({ offset: 10, limit: 5 });
  });

  it('binds every value when it creates a commodity', async () => {
    query.mockResolvedValue([1, 0]);

    await service.createCommodity(
      { columnId: 2, name: '亚索', description: '疾风剑豪', marketPrice: 800, saleMoney: 900 },
      'Kid',
    );

    const [sql, options] = query.mock.calls[0];
    expect(sql).toContain(':name');
    expect(sql).not.toContain('亚索');
    expect(options.replacements).toMatchObject({ name: '亚索', username: 'Kid' });
  });

  it('only updates the fields the client sent', async () => {
    query.mockResolvedValue([{ affectedRows: 1 }]);

    await service.updateCommodity({ id: 1, saleMoney: 1200 }, 'Kid');

    const [sql, options] = query.mock.calls[0];
    expect(sql).toContain('sale_money = :sale_money');
    expect(sql).not.toContain('commodity_name =');
    expect(options.replacements).toMatchObject({ id: 1, sale_money: '1200', username: 'Kid' });
  });

  it('reports a commodity that does not exist', async () => {
    query.mockResolvedValue([{ affectedRows: 0 }]);
    findByPk.mockResolvedValue(null);

    await expect(service.updateCommodity({ id: 99, saleMoney: 1 }, 'Kid')).rejects.toThrow(/不存在/);
  });

  it('deletes a commodity', async () => {
    query.mockResolvedValue([{ affectedRows: 1 }]);

    const result = await service.deleteCommodity({ id: 1 });

    expect(result).toEqual({ code: 200, msg: 'Success' });
  });

  it('reports a commodity that does not exist when it deletes', async () => {
    query.mockResolvedValue([{ affectedRows: 0 }]);

    await expect(service.deleteCommodity({ id: 99 })).rejects.toThrow(/不存在/);
  });
});
