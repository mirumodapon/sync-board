import { mountBoardApp } from '@sync-board/ui'
import { __Component__ } from './Layout.tsx'
import meta from './layout.meta.ts'
import './styles.css'

mountBoardApp({ meta, Layout: __Component__ })
