import original from '../topik-grammar-140-v4.json'
import { registerBanks } from './question-schema.js'

const additional = import.meta.glob('./data/*.json', { eager: true, import: 'default' })
export const { questions, sets } = registerBanks({ 'topik-grammar-140-v4.json': original, ...additional })
