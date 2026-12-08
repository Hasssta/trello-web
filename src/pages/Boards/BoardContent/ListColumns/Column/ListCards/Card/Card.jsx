import { Card as MuiCard } from '@mui/material'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import CardActions from '@mui/material/CardActions'
import CardContent from '@mui/material/CardContent'
import CardMedia from '@mui/material/CardMedia'
import GroupIcon from '@mui/icons-material/Group'
import CommentIcon from '@mui/icons-material/Comment'
import AttachmentIcon from '@mui/icons-material/Attachment'

import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Opacity } from '@mui/icons-material'

function Card({ card }) {
  const shoudShowCardActions = () => {
    return !!card?.memberIds?.length || !!card?.comments?.length || !!card?.attachments?.length
  }

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: card._id,
    data: { ... card }
  })

  const dndKitCardStyles = {
    // touchAction: 'none', // Dung cho sensor default dang PointerSensor
    /* Nếu sử dụng CSS.Transform thì sẽ bị lỗi dạng stretch (Kéo col này sang col khác bị co lại theo kích thước thay vì giữ nguyên) */
    transform: CSS.Translate.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : undefined,
    border: isDragging ? '1px solid #2ecc71' : undefined

  }

  return (
    <MuiCard
      ref={setNodeRef}
      style={dndKitCardStyles}
      {...attributes}
      {...listeners}

      sx={{
        cursor: 'pointer',
        boxShadow: '0px 1px 1px rgba(0, 0, 0, 0.2)',
        // overflow: 'unset',
        // display: card?.FE_PlaceholderCard ? 'none' : 'block',
        overflow: card?.FE_PlaceholderCard ? 'hidden' : 'unset',
        height: card?.FE_PlaceholderCard ? '1px' : 'unset'
      }}>
      {card?.cover &&
        <CardMedia
          sx={{ height: 140 }}
          image={card?.cover}
        />
      }
      <CardContent sx={{ p: 1.5, '&:last-child': { p: 1.5 } }}>
        <Typography> {card?.title} </Typography>
      </CardContent>

      {shoudShowCardActions() &&
        <CardActions sx={{ p: '0 4px 8px 4px' }}>
          {!!card?.memberIds?.length && <Button startIcon={<GroupIcon />} size="small">{card?.memberIds?.length}</Button>}
          {/* <Button startIcon={<GroupIcon />} size="small">20</Button> */}
          {!!card?.comments?.length && <Button startIcon={<CommentIcon />} size="small">{card?.comments?.length}</Button>}
          {/* <Button startIcon={<CommentIcon />} size="small">29</Button> */}
          {!!card?.attachments?.length && <Button startIcon={<AttachmentIcon />} size="small">{card?.attachments?.length}</Button>}
          {/* <Button startIcon={<AttachmentIcon />} size="small">15</Button> */}
        </CardActions>
      }
    </MuiCard>
  )
}

export default Card
