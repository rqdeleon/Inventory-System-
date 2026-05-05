'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CheckCircle, PackageCheck, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  confirmPurchaseOrder,
  cancelPurchaseOrder,
  receivePurchaseOrder,
} from '@/lib/actions/purchase-orders'
import type { OrderStatus } from './columns'

interface POActionsProps {
  id: string
  status: OrderStatus
}

export function POActions({ id, status }: POActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)

  async function handleConfirm() {
    setLoading('confirm')
    const result = await confirmPurchaseOrder(id)
    setLoading(null)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Purchase order confirmed.')
      router.refresh()
    }
  }

  async function handleReceive() {
    setLoading('receive')
    const result = await receivePurchaseOrder(id)
    setLoading(null)
    setReceiveOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Stock received and order completed.')
      router.refresh()
    }
  }

  async function handleCancel() {
    setLoading('cancel')
    const result = await cancelPurchaseOrder(id)
    setLoading(null)
    setCancelOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Purchase order cancelled.')
      router.refresh()
    }
  }

  if (status === 'completed' || status === 'cancelled') return null

  return (
    <>
      <div className="flex gap-2">
        {status === 'draft' && (
          <Button onClick={handleConfirm} disabled={!!loading}>
            <CheckCircle className="mr-2 h-4 w-4" />
            {loading === 'confirm' ? 'Confirming…' : 'Confirm Order'}
          </Button>
        )}
        {status === 'confirmed' && (
          <Button onClick={() => setReceiveOpen(true)} disabled={!!loading}>
            <PackageCheck className="mr-2 h-4 w-4" />
            Receive Stock
          </Button>
        )}
        {(status === 'draft' || status === 'confirmed') && (
          <Button
            variant="outline"
            onClick={() => setCancelOpen(true)}
            disabled={!!loading}
            className="text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
          >
            <XCircle className="mr-2 h-4 w-4" />
            Cancel Order
          </Button>
        )}
      </div>

      {/* Receive stock confirmation */}
      <Dialog open={receiveOpen} onOpenChange={setReceiveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-primary" />
              Receive Stock
            </DialogTitle>
            <DialogDescription>
              This will add all ordered quantities to stock and mark the order as completed. This
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReceiveOpen(false)}
              disabled={loading === 'receive'}
            >
              Cancel
            </Button>
            <Button onClick={handleReceive} disabled={loading === 'receive'}>
              {loading === 'receive' ? 'Receiving…' : 'Confirm Receipt'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel confirmation */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              Cancel Purchase Order
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this order? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={loading === 'cancel'}
            >
              Keep Order
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={loading === 'cancel'}
            >
              {loading === 'cancel' ? 'Cancelling…' : 'Cancel Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
