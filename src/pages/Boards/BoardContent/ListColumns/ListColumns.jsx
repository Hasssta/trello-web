import { Button } from '@mui/material'
import Column from './Column/Column.jsx'

import Box from '@mui/material/Box'
import NoteAddIcon from '@mui/icons-material/NoteAdd'

function ListColumns({ columns }) {

  return (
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
          sx={{color: 'white', width: '100%', justifyContent: 'flex-start', pl: 2.5, textTransform: 'none'}}
        >Add new column</Button>
      </Box>

    </Box>
  )
}

export default ListColumns
