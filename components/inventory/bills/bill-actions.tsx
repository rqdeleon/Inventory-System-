'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { CheckCircle, DollarSign, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { confirmBill, cancelBill, markBillPaid } from '@/lib/actions/bills'
import type { BillStatus } from './columns'

interface BillActionsProps {
  id: string
  status: BillStatus
}

export function BillActions({ id, status }: BillActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [paidOpen, setPaidOpen] = useState(false)

  async function handleConfirm() {
    setLoading('confirm')
    const result = await confirmBill(id)
    setLoading(null)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Bill marked as received.')
      router.refresh()
    }
  }

  async function handleMarkPaid() {
    setLoading('paid')
    const result = await markBillPaid(id)
    setLoading(null)
    setPaidOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Bill marked as paid.')
      router.refresh()
    }
  }

  async function handleCancel() {
    setLoading('cancel')
    const result = await cancelBill(id)
    setLoading(null)
    setCancelOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Bill cancelled.')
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
            {loading === 'confirm' ? 'Saving…' : 'Mark Received'}
          </Button>
        )}
        {status === 'confirmed' && (
          <Button onClick={() => setPaidOpen(true)} disabled={!!loading}>
            <DollarSign className="mr-2 h-4 w-4" />
            Mark as Paid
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
            Cancel Bill
          </Button>
        )}
      </div>

      {/* Mark paid confirmation */}
      <Dialog open={paidOpen} onOpenChange={setPaidOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-primary" />
              Mark Bill as Paid
            </DialogTitle>
            <DialogDescription>
              This will record full payment and mark the bill as completed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPaidOpen(false)}
              disabled={loading === 'paid'}
            >
              Cancel
            </Button>
            <Button onClick={handleMarkPaid} disabled={loading === 'paid'}>
              {loading === 'paid' ? 'Saving…' : 'Confirm Payment'}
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
              Cancel Bill
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel this bill? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={loading === 'cancel'}
            >
              Keep Bill
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={loading === 'cancel'}
            >
              {loading === 'cancel' ? 'Cancelling…' : 'Cancel Bill'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
