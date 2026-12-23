export interface Reply {
  status: number;
  body: unknown;
}

export const ok = (body: unknown): Reply => ({ status: 200, body });

export const fail = (status: number, code: string, message: string): Reply => ({ status, body: { code, message } });
