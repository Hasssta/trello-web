import ListColumns from './ListColumns/ListColumns.jsx'
import { mapOrder } from '~/utils/sorts.js'
import { useEffect, useState } from 'react'

import Box from '@mui/material/Box'
import { arrayMove } from '@dnd-kit/sortable'
import {
  DndContext,
  PointerSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core'


function BoardContent({ board }) {
  // Neu dung pointer sensor thi phai su dung CSS touch-action: 'none' o nhung phan tu keo tha
  // const pointerSensor = useSensor(PointerSensor, {
  //   // Yeu cau chuot di chuyen 10px moi active event
  //   activationConstraint: {
  //     distance: 10
  //   }
  // })

  const mouseSensor = useSensor(MouseSensor, {
    // Yeu cau chuot di chuyen 10px moi active event
    activationConstraint: {
      distance: 10
    }
  })

  const touchSensor = useSensor(TouchSensor, {
    // Nhan giu 250ms va di chuyen 5px moi active event
    activationConstraint: {
      delay: 250,
      tolerance: 500
    }
  })

  // const sensors = useSensors(pointerSensor)
  // Uu tien su dung mouseSensor va touchSensor de co trai nghiem tot nhat tren mobile, khong bi bug
  const sensors = useSensors(mouseSensor, touchSensor)


  const [orderedColumns, setOrderedColumns] = useState([])

  useEffect(() => {
    setOrderedColumns(mapOrder(board?.columns, board?.columnOrderIds, '_id'))
  }, [board])

  const handleDragEnd = (event) => {
    console.log('drag end', event)
    const { active, over } = event

    // Kiem tra neu khong co over thi return luon (khi keo ra ngoai/ keo linh tinh thi over = null)
    if (!over) return
    // Neu vi tri sau khi keo tha khac voi vi tri ban dau
    if (active.id !== over.id) {
      const oldIndex = orderedColumns.findIndex((column) => column._id === active.id)
      const newIndex = orderedColumns.findIndex((column) => column._id === over.id)

      // dung arrayMove cua dnd-kit de sap xep lai mang Columns ban dau
      const dndOrderedColumns = arrayMove(orderedColumns, oldIndex, newIndex)
      // 2 cau lenh log duoi de mai sau lam API
      // const dndOrderedColumnIds = dndOrderedColumns.map(c => c._id)
      // console.log('dndOrderedColumns', dndOrderedColumns)
      // console.log('dndOrderedColumnIds', dndOrderedColumnIds)

      // Cap nhat state column sau khi keo tha
      setOrderedColumns(dndOrderedColumns)
    }
  }

  return (
    <DndContext onDragEnd={handleDragEnd} sensors={sensors}>
      <Box sx={{
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#34495e' : '#1976d2'),
        width: '100%',
        height: (theme) => theme.trello.boardContentHeight,
        p: '10px 0'
      }}>
        <ListColumns columns={orderedColumns} />
      </Box>
    </DndContext>
  )
}

export default BoardContent