import { mountBoardApp } from '@sync-board/ui'
import { TennisClassic } from './Layout.tsx'
import meta from './layout.meta.ts'
import './styles.css'

mountBoardApp({ meta, Layout: TennisClassic })
