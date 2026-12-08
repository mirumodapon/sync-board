import { mountBoardApp } from '@sync-board/ui'
import { TableTennisClassic } from './Layout.tsx'
import meta from './layout.meta.ts'
import './styles.css'

mountBoardApp({ meta, Layout: TableTennisClassic })
