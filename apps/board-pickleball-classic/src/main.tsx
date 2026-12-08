import { mountBoardApp } from '@sync-board/ui'
import { PickleballClassic } from './Layout.tsx'
import meta from './layout.meta.ts'
import './styles.css'

mountBoardApp({ meta, Layout: PickleballClassic })
