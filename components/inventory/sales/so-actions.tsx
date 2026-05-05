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
  confirmSalesOrder,
  cancelSalesOrder,
  fulfillSalesOrder,
} from '@/lib/actions/sales-orders'
import type { OrderStatus } from './columns'

interface SOActionsProps {
  id: string
  status: OrderStatus
}

export function SOActions({ id, status }: SOActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [fulfillOpen, setFulfillOpen] = useState(false)

  async function handleConfirm() {
    setLoading('confirm')
    const result = await confirmSalesOrder(id)
    setLoading(null)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Sales order confirmed.')
      router.refresh()
    }
  }

  async function handleFulfill() {
    setLoading('fulfill')
    const result = await fulfillSalesOrder(id)
    setLoading(null)
    setFulfillOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Order fulfilled and stock updated.')
      router.refresh()
    }
  }

  async function handleCancel() {
    setLoading('cancel')
    const result = await cancelSalesOrder(id)
    setLoading(null)
    setCancelOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Sales order cancelled.')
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
          <Button onClick={() => setFulfillOpen(true)} disabled={!!loading}>
            <PackageCheck className="mr-2 h-4 w-4" />
            Fulfill Order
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

      {/* Fulfill order confirmation */}
      <Dialog open={fulfillOpen} onOpenChange={setFulfillOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-primary" />
              Fulfill Order
            </DialogTitle>
            <DialogDescription>
              This will deduct all ordered quantities from stock and mark the order as completed.
              This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFulfillOpen(false)}
              disabled={loading === 'fulfill'}
            >
              Cancel
            </Button>
            <Button onClick={handleFulfill} disabled={loading === 'fulfill'}>
              {loading === 'fulfill' ? 'Fulfilling…' : 'Confirm Fulfillment'}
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
              Cancel Sales Order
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
