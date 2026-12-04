import { Button } from '@mui/material'
import Column from './Column/Column.jsx'

import Box from '@mui/material/Box'
import NoteAddIcon from '@mui/icons-material/NoteAdd'
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable'


function ListColumns({ columns }) {
  /**
  SortableContext yêu cầu items là một mảng dạng ['id_1', 'id_2', 'id_3'] chứ không phải [{'id': 'id_1'}, {'id': 'id_2'}, {'id': 'id_3'}].
  Nếu không đúng thì vẫn kéo thả được nhưng mà sẽ không có animation.
  */

  return (
    <SortableContext items = {columns?.map(c => c._id)} strategy={horizontalListSortingStrategy}>
      <Box sx={{
        bgcolor: 'inherit',
        width: '100%',
        height: '100%',
        display: 'flex',
        overflowX: 'auto',
        overflowY: 'hidden',
        '&::-webkit-scrollbar-track': { m: 2 }
      }}>
        {/* List of columns from mock-data */}
        {/* {columns?.map((column, index) => {
          return <Column key={column._id}/>
        })} */}
        {columns?.map( column => <Column key={column._id} column={column} /> )}


        {/* Board Column test 01*/}
        {/* <Column /> */}

        {/* Button add new column */}
        <Box sx={{
          minWidth: '200px',
          maxWidth: '200px',
          mx: 2,
          borderRadius: '6px',
          height: 'fit-content',
          bgcolor: '#ffffff3d'
        }}>
          <Button
            startIcon={<NoteAddIcon />}
            sx={{ color: 'white', width: '100%', justifyContent: 'flex-start', pl: 2.5, textTransform: 'none' }}
          >Add new column</Button>
        </Box>

      </Box>
    </SortableContext>
  )
}

export default ListColumns
