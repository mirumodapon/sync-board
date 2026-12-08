import { mountBoardApp } from '@sync-board/ui'
import { BasketballClassic } from './Layout.tsx'
import meta from './layout.meta.ts'
import './styles.css'

mountBoardApp({ meta, Layout: BasketballClassic })
