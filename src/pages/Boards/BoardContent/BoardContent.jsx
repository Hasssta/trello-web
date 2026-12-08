import ListColumns from './ListColumns/ListColumns.jsx'
import Column from './ListColumns/Column/Column.jsx'
import Card from './ListColumns/Column/ListCards/Card/Card.jsx'
import { mapOrder } from '~/utils/sorts.js'
import { useCallback, useEffect, useState, useRef } from 'react'

import Box from '@mui/material/Box'
import { arrayMove } from '@dnd-kit/sortable'
import {
  DndContext,
  PointerSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
  defaultDropAnimationSideEffects,
  closestCorners,
  closestCenter,
  pointerWithin,
  rectIntersection,
  getFirstCollision
} from '@dnd-kit/core'

import { cloneDeep, isEmpty } from 'lodash'

import {generatePlaceholderCard} from '~/utils/formatters.js'

const ACTIVE_DRAG_ITEM_TYPE = {
  COLUMN: 'ACTIVE_DRAG_ITEM_TYPE_COLUMN',
  CARD: 'ACTIVE_DRAG_ITEM_TYPE_CARD'
}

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

  // CUng mot thoi diem, chi keo Column hoac Card
  const [activeDragItemId, setActiveDragItemId] = useState(null)
  const [activeDragItemType, setActiveDragItemType] = useState(null)
  const [activeDragItemData, setActiveDragItemData] = useState(null)
  const [oldColumnWhenDraggingCard, setOldColumnWhenDraggingCard] = useState(null)

  // Diem va cham cuoi cung - xu li thuat toan phat hien va cham
  const lastOverId = useRef(null)

  useEffect(() => {
    setOrderedColumns(mapOrder(board?.columns, board?.columnOrderIds, '_id'))
  }, [board])

  // Tim column theo cardId
  const findColumnByCardId = (cardId) => {
    // Doan nay can luu y, ta su dung c.cards thay vi c.cardOrderIds boi vi o buoc handleDragover ta se lam du lieu cho cards hoan chinh truoc roi moi tao ra cardOrderIds moi
    return orderedColumns.find((column) => column?.cards?.map(card => card._id)?.includes(cardId))
  }

  // Cap nhat lai state khi di chuyen card giua cac colum khac nhau
  // Đây là hàm được viết ra vì trong dragOver và dragEnd đều sử dụng chung 1 đoạn code, nhưng hiện tại thì không sử dụng được
  const moveCardBetweenDifferentColumns = (
    active,
    over,
    overColumn,
    activeColumn,
    activeDraggingCardId,
    activeDraggingCardData,
    overCardId
  ) => {
    setOrderedColumns(prevColumns => {
      // Tim vi tri cua overcard trong column dich ( noi ma card sap duoc tha vao )
      const overCardIndex = overColumn?.cards?. findIndex(card => card._id === overCardId )

      // Logic tinh toan "Card Index moi" ( tren hoac duoi cua overCard ) lay chuan ra tu code thu vien ???
      let newCardIndex
      const isBelowOverItem = active.rect.current.translated &&
        active.rect.current.translated.top > over.rect.top + over.rect.height
      const modifier = isBelowOverItem ? 1 : 0

      newCardIndex = overCardIndex >= 0 ? overCardIndex + modifier : overColumn?.cards?.length + 1

      // clone mang orderedColumnsState cu ra mot cai moi de xu ly data roi return - cap nhat lai orderedColumnsState moi
      const nextColumns = cloneDeep(prevColumns)
      const nextActiveColumn = nextColumns.find(column => column._id === activeColumn._id)
      const nextOverColumn = nextColumns.find(column => column._id === overColumn._id)

      if (nextActiveColumn) {
        // Xoa card dang keo tha khoi column ban dau
        nextActiveColumn.cards = nextActiveColumn.cards.filter(card => card._id !== activeDraggingCardId)

        // Them placeholder card neu column rong
        if (isEmpty(nextActiveColumn.cards)) {
          nextActiveColumn.cards = [generatePlaceholderCard(nextActiveColumn)]
        }

        // Cap nhat lai cardOrderIds de chuan du lieu
        nextActiveColumn.cardOrderIds = nextActiveColumn.cards.map(card => card._id)
      }

      // nextOverColumn la column moi
      if (nextOverColumn) {
        // Kiem tra card dang keo tha co ton tai trong column dich khong, neu co thi xoa di de tranh bi duplicate
        nextOverColumn.cards = nextOverColumn.cards.filter(card => card._id !== activeDraggingCardId)
        // Doi voi truong hop DragEnd thi ta phai cap nhat chuan lai du lieu column id trong card sau khi keo card giua 2 column khac nhau
        const rebuild_activeDraggingCardData = { ...activeDraggingCardData, columnId: nextOverColumn._id }
        // Them card dang keo tha vao column dich tai vi tri moi
        nextOverColumn.cards= nextOverColumn.cards.toSpliced(newCardIndex, 0, rebuild_activeDraggingCardData)

        nextOverColumn.cardOrderIds = nextOverColumn.cards.map(card => card._id)
      }
      // console.log('overCardIndex', overCardIndex)
      return nextColumns
    })
  }
  // Trigger khi bat dau keo mot phan tu
  const handleDragStart = (event) => {
    // console.log('drag start', event)
    setActiveDragItemId(event?.active?.id)
    setActiveDragItemType(event?.active?.data?.current?.columnId ? ACTIVE_DRAG_ITEM_TYPE.CARD : ACTIVE_DRAG_ITEM_TYPE.COLUMN)
    setActiveDragItemData(event?.active?.data?.current)

    // Neu la hanh dong keo card thi moi thuc hien hanh dong set gia tri
    if (event?.active?.data?.current?.columnId) {
      setOldColumnWhenDraggingCard(findColumnByCardId(event?.active?.id))
    }
  }

  // Trigger khi keo mot phan tu qua mot phan tu khac
  const handleDragOver = (event) => {
    // console.log('drag over', event)
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) {
      // Khong lam gi khi keo column
      // Con neo keo card thi xu li them de co the keo card qua lai giua cac columns
      // console.log('Hanh dong keo qua column - Currently do nothing')
    }
    const { active, over } = event
    // Neu khong ton tai over ( viec keo tha linh tinh ) thi ta return tranh loi
    if (!active || !over) return

    // active Dragging Card Id va data cua card dang keo tha
    const { 'id' : activeDraggingCardId, 'data': { current: activeDraggingCardData } } = active
    // overCard la card ma duoc tuong tac bang keo tha
    const { 'id': overCardId } = over

    // Tim 2 colums theo cardId
    const activeColumn = findColumnByCardId(activeDraggingCardId)
    const overColumn = findColumnByCardId(overCardId)
    // console.log('activeColumn', activeColumn)
    // console.log('overColumn', overColumn)

    // Neu khong ton tai 1 trong 2 column thi return tranh loi
    if (!activeColumn || !overColumn) return

    // Xu ly logic o day, chi khi nao keo card qua 2 column khac nhau , con keo card trong chinh column ban dau thif khong lam gi
    // Vi day la xu ly luc keo (DragOver), con xu li luc keo xong xuoi thi no la van de khac o handleDragEnd
    if (activeColumn._id !== overColumn._id) {
      setOrderedColumns(prevColumns => {
        // Tim vi tri cua overcard trong column dich ( noi ma card sap duoc tha vao )
        const overCardIndex = overColumn?.cards?. findIndex(card => card._id === overCardId )

        // Logic tinh toan "Card Index moi" ( tren hoac duoi cua overCard ) lay chuan ra tu code thu vien ???
        let newCardIndex
        const isBelowOverItem = active.rect.current.translated &&
          active.rect.current.translated.top > over.rect.top + over.rect.height
        const modifier = isBelowOverItem ? 1 : 0

        newCardIndex = overCardIndex >= 0 ? overCardIndex + modifier : overColumn?.cards?.length + 1

        // clone mang orderedColumnsState cu ra mot cai moi de xu ly data roi return - cap nhat lai orderedColumnsState moi
        const nextColumns = cloneDeep(prevColumns)
        const nextActiveColumn = nextColumns.find(column => column._id === activeColumn._id)
        const nextOverColumn = nextColumns.find(column => column._id === overColumn._id)

        if (nextActiveColumn) {
          // Xoa card dang keo tha khoi column ban dau
          nextActiveColumn.cards = nextActiveColumn.cards.filter(card => card._id !== activeDraggingCardId)

          if (isEmpty(nextActiveColumn.cards)) {
            nextActiveColumn.cards = [generatePlaceholderCard(nextActiveColumn)]
          }
          // Cap nhat lai cardOrderIds de chuan du lieu
          nextActiveColumn.cardOrderIds = nextActiveColumn.cards.map(card => card._id)
        }

        // nextOverColumn la column moi
        if (nextOverColumn) {
          // Kiem tra card dang keo tha co ton tai trong column dich khong, neu co thi xoa di de tranh bi duplicate
          nextOverColumn.cards = nextOverColumn.cards.filter(card => card._id !== activeDraggingCardId)
          // Doi voi truong hop DragEnd thi ta phai cap nhat chuan lai du lieu column id trong card sau khi keo card giua 2 column khac nhau
          const rebuild_activeDraggingCardData = { ...activeDraggingCardData, columnId: nextOverColumn._id }
          // Them card dang keo tha vao column dich tai vi tri moi
          nextOverColumn.cards= nextOverColumn.cards.toSpliced(newCardIndex, 0, rebuild_activeDraggingCardData)

          // Xoa card placeholder neu column khong con rong nua
          nextOverColumn.cards = nextOverColumn.cards.filter(card => !card?.FE_PlaceholderCard)

          nextOverColumn.cardOrderIds = nextOverColumn.cards.map(card => card._id)
        }
        // console.log('overCardIndex', overCardIndex)
        return nextColumns

        /**
          Trên video thì ta có thể lược bỏ nguyên setOrderedColumns và thay bằng hàm ta đa viết sắn 
          moveCardBetweenDifferentColumns (
            active,
            over,
            overColumn,
            activeColumn,
            activeDraggingCardId,
            activeDraggingCardData,
            overCardId
          )
          Nhưng hiện tại lại không làm thế được :Đ ???
          */
      })
    }
  }

  // Trigger khi tha mot phan tu
  const handleDragEnd = (event) => {
    // console.log('drag end', event)
    const { active, over } = event

    // Neu khong ton tai over ( viec keo tha linh tinh ) thi ta return tranh loi
    if (!active || !over) return

    // Xu li keo tha card
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.CARD) {
      // active Dragging Card Id va data cua card dang keo tha
      const { 'id' : activeDraggingCardId, 'data': { current: activeDraggingCardData } } = active
      // overCard la card ma duoc tuong tac bang keo tha
      const { 'id': overCardId } = over

      // Tim 2 colums theo cardId
      const activeColumn = findColumnByCardId(activeDraggingCardId)
      const overColumn = findColumnByCardId(overCardId)

      // Neu khong ton tai 1 trong 2 column thi return tranh loi
      if (!activeColumn || !overColumn) return

      // console.log('oldColumnWhenDraggingCard', oldColumnWhenDraggingCard)
      // console.log('overColumn', overColumn)

      // Hanh dong keo tha card giua 2 column khac nhau
      // Phai dung toi avtiveDragItemData.colunmId hoac oldColumnWhenDraggingCard._id (set vao State truoc handleDragStart) chu khong phai active data trong scope handleDragEnd vi sau khi di qua DragOver toi day thi state da duoc update mot lan roi
      if (oldColumnWhenDraggingCard._id !== overColumn._id) {
        //
        setOrderedColumns(prevColumns => {
          // Tim vi tri cua overcard trong column dich ( noi ma card sap duoc tha vao )
          const overCardIndex = overColumn?.cards?. findIndex(card => card._id === overCardId )

          // Logic tinh toan "Card Index moi" ( tren hoac duoi cua overCard ) lay chuan ra tu code thu vien ???
          let newCardIndex
          const isBelowOverItem = active.rect.current.translated &&
            active.rect.current.translated.top > over.rect.top + over.rect.height
          const modifier = isBelowOverItem ? 1 : 0

          newCardIndex = overCardIndex >= 0 ? overCardIndex + modifier : overColumn?.cards?.length + 1

          // clone mang orderedColumnsState cu ra mot cai moi de xu ly data roi return - cap nhat lai orderedColumnsState moi
          const nextColumns = cloneDeep(prevColumns)
          const nextActiveColumn = nextColumns.find(column => column._id === activeColumn._id)
          const nextOverColumn = nextColumns.find(column => column._id === overColumn._id)

          if (nextActiveColumn) {
            // Xoa card dang keo tha khoi column ban dau
            nextActiveColumn.cards = nextActiveColumn.cards.filter(card => card._id !== activeDraggingCardId)

            if (isEmpty(nextActiveColumn.cards)) {
              nextActiveColumn.cards = [generatePlaceholderCard(nextActiveColumn)]
            }


            // Cap nhat lai cardOrderIds de chuan du lieu
            nextActiveColumn.cardOrderIds = nextActiveColumn.cards.map(card => card._id)
          }

          // nextOverColumn la column moi
          if (nextOverColumn) {
            // Kiem tra card dang keo tha co ton tai trong column dich khong, neu co thi xoa di de tranh bi duplicate
            nextOverColumn.cards = nextOverColumn.cards.filter(card => card._id !== activeDraggingCardId)
            // Doi voi truong hop DragEnd thi ta phai cap nhat chuan lai du lieu column id trong card sau khi keo card giua 2 column khac nhau
            const rebuild_activeDraggingCardData = { ...activeDraggingCardData, columnId: nextOverColumn._id }
            // Them card dang keo tha vao column dich tai vi tri moi
            nextOverColumn.cards= nextOverColumn.cards.toSpliced(newCardIndex, 0, rebuild_activeDraggingCardData)

            // Xoa card placeholder neu column khong con rong nua
            nextOverColumn.cards = nextOverColumn.cards.filter(card => !card?.FE_PlaceholderCard)

            nextOverColumn.cardOrderIds = nextOverColumn.cards.map(card => card._id)
          }
          // console.log('overCardIndex', overCardIndex)
          return nextColumns

          /**
          Trên video thì ta có thể lược bỏ nguyên setOrderedColumns và thay bằng hàm ta đa viết sắn 
          moveCardBetweenDifferentColumns (
            active,
            over,
            overColumn,
            activeColumn,
            activeDraggingCardId,
            activeDraggingCardData,
            overCardId
          )
          Nhưng hiện tại lại không làm thế được :Đ ???
          */
        })
      } else {
        // Hanh dong keo tha card trong cung 1 column

        // Lay vi tri cu tu thang oldColumnWhenDraggingCard
        const oldCardIndex = oldColumnWhenDraggingCard?.cards?.findIndex((column) => column._id === activeDragItemId)
        // Lay vi tri moi tu thang overColumns
        const newCardIndex = overColumn?.cards?.findIndex((column) => column._id === overCardId)

        const dndOrderedCards = arrayMove(oldColumnWhenDraggingCard?.cards, oldCardIndex, newCardIndex)

        setOrderedColumns(prevColumns => {
          // clone mang orderedColumnsState cu ra mot cai moi de xu ly data roi return - cap nhat lai orderedColumnsState moi
          const nextColumns = cloneDeep(prevColumns)
          // Tim toi column ma ta dang tha
          const targetColumn = nextColumns.find(column => column._id === overColumn._id)
          // Cap nhat lai cards va cardOrderIds cua column do
          targetColumn.cards = dndOrderedCards
          targetColumn.cardOrderIds = dndOrderedCards.map(card => card._id)
          // Tra ve gia tri state moi chuan vi tri
          return nextColumns
        })

        // Self code
        // const oldCardIndex = activeColumn?.cards?.findIndex((card) => card._id === active.id)
        // const newCardIndex = overColumn?.cards?.findIndex((card) => card._id === over.id)

        // const dndOrderedCards = arrayMove(overColumn?.cards, oldCardIndex, newCardIndex)
        // const currentColumnIndex = orderedColumns.findIndex((column) => column._id === overColumn._id)
        // const dndOrderedColumns = cloneDeep(orderedColumns)
        // dndOrderedColumns[currentColumnIndex].cards = dndOrderedCards
        // dndOrderedColumns[currentColumnIndex].cardOrderIds = dndOrderedCards.map(card => card._id)
        // setOrderedColumns(dndOrderedColumns)
      }
    }

    // Xu li keo tha column
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) {
      // Neu vi tri sau khi keo tha khac voi vi tri ban dau
      if (active.id !== over.id) {
        // Lay vi tri cu cua tk active
        const oldColumnIndex = orderedColumns.findIndex((column) => column._id === active.id)
        // Lay vi tri moi cua tk active sau khi keo tha
        const newColumnIndex = orderedColumns.findIndex((column) => column._id === over.id)

        // dung arrayMove cua dnd-kit de sap xep lai mang Columns ban dau
        const dndOrderedColumns = arrayMove(orderedColumns, oldColumnIndex, newColumnIndex)
        // 2 cau lenh log duoi de mai sau lam API
        // const dndOrderedColumnIds = dndOrderedColumns.map(c => c._id)
        // console.log('dndOrderedColumns', dndOrderedColumns)
        // console.log('dndOrderedColumnIds', dndOrderedColumnIds)

        // Cap nhat state column sau khi keo tha
        setOrderedColumns(dndOrderedColumns)
      }
    }

    // Sau khi keo tha xong thi reset cac state lien quan den drag item
    setActiveDragItemId(null)
    setActiveDragItemType(null)
    setActiveDragItemData(null)
    setOldColumnWhenDraggingCard(null)
  }

  const customDropAnimation = {
    sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.5' } } })
  }

  // chung ta se custom lai chien luoc / thuat toan phat hien va cham toi uu cho viec keo tha card qua lai giua cac column khac nhau, tranh bi bug flickering + sai lech du lieu
  const collisionDetectionStrategy = useCallback((args) => {
    if (activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) {
      return closestCorners( { ...args} )
    }

    const pointerIntersections = pointerWithin(args)

    if (!pointerIntersections?.length) return

    // const intersections = !!pointerIntersections?.length 
    //   ? pointerIntersections 
    //   : rectIntersection(args)
    // hoac ta co the dung const intersections = pointerIntersections.length > 0 ? pointerIntersections : rectIntersection(args)

    let overId = getFirstCollision(pointerIntersections, 'id')
    if (overId) {
      // Neu over la column thi se tim toi cardId gan nhat trong khu vuc va cham do dua vao thuat toan phat hien va cham closestCenter hoac closestCorners. Tuy nhien thi dung closestCenter se muot hon

      const checkColumn = orderedColumns.find(column => column._id === overId)

      if (checkColumn) {
        overId = closestCorners({
          ...args,
          droppableContainers: args.droppableContainers.filter(container => {
            (container.id !== overId && checkColumn) && (checkColumn?.cardOrderIds?.includes(container.id))})
        })[0]?.id
      }
      lastOverId.current = overId
      return [{ 'id': overId }]
    }
    // Neu overId la null thi ta se tra ve mang trong de tranh crash trang
    return lastOverId.current ? [{ 'id': lastOverId.current }] : []
  }, [activeDragItemType, orderedColumns])

  return (
    <DndContext
      sensors={sensors}
      // Thuat toan phat hien pha cham, khong co no thi card voi cover lon se khong keo qua Column khac duoc vi luc nay no bi conflict giua card va column, va ta dung closetCorners thay vi closestCenter
      // Neu chi dung closestCorners thi se bi bug flickering + sai lech du lieu
      // collisionDetection={closestCorners}

      // tu custom thuat toan nang cao phat hien va cham
      collisionDetection={collisionDetectionStrategy}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <Box sx={{
        bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#34495e' : '#1976d2'),
        width: '100%',
        height: (theme) => theme.trello.boardContentHeight,
        p: '10px 0'
      }}>
        <ListColumns columns={orderedColumns} />
        <DragOverlay dropAnimation={customDropAnimation}>
          {!activeDragItemType && null }
          {(activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.COLUMN) && <Column column={activeDragItemData} />}
          {(activeDragItemType === ACTIVE_DRAG_ITEM_TYPE.CARD) && <Card card={activeDragItemData} />}
        </DragOverlay>
      </Box>
    </DndContext>
  )
}

export default BoardContent