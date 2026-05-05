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
import { confirmInvoice, cancelInvoice, markInvoicePaid } from '@/lib/actions/invoices'
import type { InvoiceStatus } from './columns'

interface InvoiceActionsProps {
  id: string
  status: InvoiceStatus
}

export function InvoiceActions({ id, status }: InvoiceActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [paidOpen, setPaidOpen] = useState(false)

  async function handleConfirm() {
    setLoading('confirm')
    const result = await confirmInvoice(id)
    setLoading(null)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Invoice issued.')
      router.refresh()
    }
  }

  async function handleMarkPaid() {
    setLoading('paid')
    const result = await markInvoicePaid(id)
    setLoading(null)
    setPaidOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Invoice marked as paid.')
      router.refresh()
    }
  }

  async function handleCancel() {
    setLoading('cancel')
    const result = await cancelInvoice(id)
    setLoading(null)
    setCancelOpen(false)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Invoice voided.')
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
            {loading === 'confirm' ? 'Issuing…' : 'Issue Invoice'}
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
            Void Invoice
          </Button>
        )}
      </div>

      {/* Mark paid confirmation */}
      <Dialog open={paidOpen} onOpenChange={setPaidOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-primary" />
              Mark Invoice as Paid
            </DialogTitle>
            <DialogDescription>
              This will record full payment and mark the invoice as completed. This cannot be
              undone.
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

      {/* Void confirmation */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              Void Invoice
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to void this invoice? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={loading === 'cancel'}
            >
              Keep Invoice
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancel}
              disabled={loading === 'cancel'}
            >
              {loading === 'cancel' ? 'Voiding…' : 'Void Invoice'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
