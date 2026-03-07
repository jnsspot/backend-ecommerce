export interface ApiResult {
  status: number;
  body: unknown;
}

export const apiResponse = {
  success<T>(data: T, meta?: { page?: number; limit?: number; total?: number; totalPages?: number }): ApiResult {
    return { status: 200, body: { success: true, data, ...(meta ? { meta } : {}) } };
  },

  created<T>(data: T): ApiResult {
    return { status: 201, body: { success: true, data } };
  },

  noContent(): ApiResult {
    return { status: 204, body: null };
  },

  error(message: string, status: number = 500, errors?: Record<string, string[]>): ApiResult {
    return { status, body: { success: false, message, ...(errors ? { errors } : {}) } };
  },

  paginated<T>(data: T[], total: number, page: number, limit: number): ApiResult {
    return {
      status: 200,
      body: {
        success: true,
        data,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    };
  },
};
