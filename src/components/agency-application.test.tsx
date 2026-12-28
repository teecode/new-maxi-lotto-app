import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BecomeAnAgent } from '@/routes/_layout/become-an-agent'
import { fetchAgencyLocations } from '@/services/AgencyApplicationService'

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => options,
}))
vi.mock('@/services/AgencyApplicationService', () => ({
  fetchAgencyLocations: vi.fn(),
  uploadFile: vi.fn(),
  submitAgencyApplication: vi.fn(),
}))
vi.mock('@/hooks/useUserProfile', () => ({ useFetchBanks: () => ({ data: [], isFetching: false }) }))
vi.mock('@/services/UserService', () => ({ resolveAccountDetails: vi.fn() }))
vi.mock('@/components/content/content-sections', () => ({ ContentSections: () => null }))
vi.mock('@/components/faq-data', () => ({ FaqList: () => null }))
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
})
vi.mock('@/components/ui/select', () => ({
  Select: ({ children, value, onValueChange, disabled }: {
    children: ReactNode; value: string; onValueChange: (value: string) => void; disabled?: boolean
  }) => (
    <select value={value || ''} disabled={disabled} onChange={(e) => onValueChange(e.target.value)}>
      <option value="" disabled>Choose</option>
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => children,
  SelectItem: ({ children, value }: { children: ReactNode; value: string }) => <option value={value}>{children}</option>,
}))

afterEach(cleanup)

async function openBusinessStep() {
  fireEvent.click(screen.getByLabelText('Bet Shop'))
  fireEvent.change(screen.getByPlaceholderText('Your first name'), { target: { value: 'Ada' } })
  fireEvent.change(screen.getByPlaceholderText('Your last name'), { target: { value: 'Example' } })
  fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: '1990-01-01' } })
  fireEvent.click(screen.getByLabelText('Female'))
  screen.getAllByPlaceholderText('e.g. 08012345678').forEach((input) =>
    fireEvent.change(input, { target: { value: '08012345678' } }))
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'ada@example.test' } })
  fireEvent.change(screen.getByPlaceholderText('Your home address'), { target: { value: 'Home' } })
  fireEvent.click(screen.getByRole('button', { name: /Next/ }))
  fireEvent.change(screen.getByPlaceholderText('Your 11-digit NIN'), { target: { value: '123' } })
  fireEvent.change(screen.getByPlaceholderText('Your 11-digit BVN'), { target: { value: '456' } })
  fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } })
  fireEvent.click(screen.getByRole('button', { name: /Next/ }))
  expect(screen.getByText('Section 3: Business Details')).toBeTruthy()
}

describe('agency location selection', () => {
  it('selects the branch automatically when the state has one branch', async () => {
    vi.mocked(fetchAgencyLocations).mockResolvedValue([
      { id: 10, name: 'Delta', areas: [{ id: 20, name: 'Warri' }] },
    ])
    render(<QueryClientProvider client={new QueryClient()}><BecomeAnAgent /></QueryClientProvider>)
    await openBusinessStep()
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'DT' } })
    await waitFor(() => expect((screen.getAllByRole('combobox')[1] as HTMLSelectElement).value).toBe('10'))
    expect(screen.getByRole('option', { name: 'Warri' })).toBeTruthy()
  })

  it('loads areas for the chosen branch and clears the LGA when the branch changes', async () => {
    vi.mocked(fetchAgencyLocations).mockResolvedValue([
      { id: 10, name: 'Delta A', areas: [{ id: 20, name: 'Warri' }] },
      { id: 11, name: 'Delta B', areas: [{ id: 21, name: 'Sapele' }] },
    ])
    render(<QueryClientProvider client={new QueryClient()}><BecomeAnAgent /></QueryClientProvider>)
    await openBusinessStep()

    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'DT' } })
    await waitFor(() => expect(fetchAgencyLocations).toHaveBeenCalledWith('DT'))
    await screen.findByRole('option', { name: 'Delta A' })
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: '10' } })
    fireEvent.change(screen.getAllByRole('combobox')[2], { target: { value: '20' } })
    expect((screen.getAllByRole('combobox')[2] as HTMLSelectElement).value).toBe('20')
    fireEvent.change(screen.getAllByRole('combobox')[1], { target: { value: '11' } })
    expect((screen.getAllByRole('combobox')[2] as HTMLSelectElement).value).toBe('')
    expect(screen.getByRole('option', { name: 'Sapele' })).toBeTruthy()
    expect(screen.queryByRole('option', { name: 'Warri' })).toBeNull()
  })
})
