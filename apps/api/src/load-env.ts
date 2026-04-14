import { config } from 'dotenv';
import { resolve } from 'path';

// 编译后位于 dist/，向上找到 apps/api/.env（Node 默认不会加载 .env）
config({ path: resolve(__dirname, '..', '.env') });
