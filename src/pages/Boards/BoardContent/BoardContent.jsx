import ListColumns from './ListColumns/ListColumns.jsx'
import {mapOrder} from '~/utils/sorts.js'

import Box from '@mui/material/Box'

function BoardContent({ board }) {
  const orderedColumns = mapOrder(board?.columns, board?.columnOrderIds, '_id')
  return (
    <Box sx={{
      bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#344495e' : '#1976d2'),
      width: '100%',
      height: (theme) => theme.trello.boardContentHeight,
      p: '10px 0'
    }}>

      <ListColumns columns={orderedColumns} />

    </Box>
  )
}

export default BoardContent