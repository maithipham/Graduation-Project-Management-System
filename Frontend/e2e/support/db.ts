import mysql from 'mysql2/promise';

// Chỉ dùng để đọc đối chiếu sau thao tác trên giao diện. Tạo / dọn dữ liệu đi qua API.
let pool: mysql.Pool | null = null;

function getPool(): mysql.Pool {
  if (!process.env.E2E_DB_HOST || !process.env.E2E_DB_NAME || !process.env.E2E_DB_USER) {
    throw new Error('Chưa cấu hình kết nối DB (E2E_DB_HOST, E2E_DB_NAME, E2E_DB_USER trong .env.e2e)');
  }
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.E2E_DB_HOST,
      port: Number(process.env.E2E_DB_PORT ?? 3306),
      database: process.env.E2E_DB_NAME,
      user: process.env.E2E_DB_USER,
      password: process.env.E2E_DB_PASSWORD,
      connectionLimit: 2,
    });
  }
  return pool;
}

export async function dbSelect<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (!/^\s*select\b/i.test(sql)) {
    throw new Error('support/db.ts chỉ cho phép câu SELECT');
  }
  const [rows] = await getPool().query(sql, params);
  return rows as T[];
}

/**
 * Ngoại lệ duy nhất cho quy tắc chỉ đọc: xóa mốc thời hạn mà chính test đã TẠO MỚI qua
 * PUT /api/v1/deadlines/batch-update (trước đó học kỳ chưa thiết lập mốc này).
 * BE không có API xóa mốc, nếu không xóa thì mốc thừa còn lại trong DB làm hỏng dữ liệu gốc của test khác.
 * Dữ liệu test còn sót (đề cương / báo cáo / đơn đăng ký của SV không xóa được) có thể đang trỏ vào mốc,
 * nên gỡ liên kết (deadline_id = NULL, trạng thái hợp lệ) trước, rồi xóa đúng 1 dòng semester_deadlines theo public_id.
 */
const DEADLINE_REF_TABLES = ['thesis_outline', 'thesis_final_report', 'advisor_registration'] as const;

export async function dbDeleteCreatedDeadline(deadlinePublicId: string): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(deadlinePublicId)) {
    throw new Error(`deadlineId không hợp lệ: ${deadlinePublicId}`);
  }
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT id FROM semester_deadlines WHERE public_id = UUID_TO_BIN(?)', [deadlinePublicId]);
    const id = (rows as Array<{ id: number }>)[0]?.id;
    if (id != null) {
      for (const table of DEADLINE_REF_TABLES) {
        await conn.query(`UPDATE ${table} SET deadline_id = NULL WHERE deadline_id = ?`, [id]);
      }
      await conn.query('DELETE FROM semester_deadlines WHERE id = ?', [id]);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function closeDb() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
