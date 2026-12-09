import { ArgumentsHost, BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { Request, Response } from 'express';

import { Logger } from '../../utils/log4js.js';
import { HttpExceptionFilter } from './http-exception.filter.js';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;

  const error = vi.spyOn(Logger, 'error').mockImplementation(() => {});
  const warn = vi.spyOn(Logger, 'warn').mockImplementation(() => {});

  const request = {
    originalUrl: '/nest-zero-to-one/user/find-one',
    method: 'POST',
    ip: '127.0.0.1',
  } as unknown as Request;

  function hostFor(res: Partial<Response>) {
    return {
      switchToHttp: () => ({
        getResponse: () => res,
        getRequest: () => request,
      }),
    } as unknown as ArgumentsHost;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    filter = new HttpExceptionFilter();
  });

  it('should be defined', () => {
    expect(filter).toBeDefined();
  });

  it('answers with the status code and the message of the exception', () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status } as unknown as Response;

    filter.catch(new BadRequestException('accountName is required'), hostFor(res));

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      error: 'Bad Request',
      message: 'accountName is required',
      msg: 'Client Error',
    });
  });

  it('answers 404 for a missing user', () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status } as unknown as Response;

    filter.catch(new NotFoundException("User 'nobody' not found"), hostFor(res));

    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404, message: "User 'nobody' not found" }),
    );
  });

  it('logs a 4xx as a warning and a 5xx as an error', () => {
    const res = { status: () => ({ json: vi.fn() }) } as unknown as Response;

    filter.catch(new BadRequestException('nope'), hostFor(res));
    expect(warn).toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();

    filter.catch(new HttpException('boom', 500), hostFor(res));
    expect(error).toHaveBeenCalled();
  });

  it('does not leak the details of a 5xx to the client', () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status } as unknown as Response;

    filter.catch(new HttpException('the database password is wrong', 500), hostFor(res));

    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 500, msg: 'Service Error' }),
    );
    expect(json.mock.calls[0][0].message).not.toContain('database password');
  });
});
