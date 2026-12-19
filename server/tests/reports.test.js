jest.mock('../src/models/Trip', () => ({ find: jest.fn() }));
jest.mock('../src/models/Branch', () => ({ findById: () => ({ populate: async () => null }) }));

const Trip = require('../src/models/Trip');
const { getBranchSummary } = require('../src/services/reportService');

const trip = (status) => ({
  status,
  transporterName: 'Ann',
  totalAmount: 1208,
  dieselPerTrip: 100,
  mileageCash: 50,
  serviceFee: 58
});

test('money counts completed trips only, and the summary lines add up', async () => {
  Trip.find.mockResolvedValue(['ASSIGNED', 'COMPLETED', 'INVOICED', 'PAID'].map(trip));
  const { summary, topTransporters } = await getBranchSummary('b1');
  const { diesel, mileage, serviceFees } = summary.totalExpenses;

  expect(summary).toMatchObject({ totalTrips: 4, completedTrips: 3, totalRevenue: 3624, netProfit: 3000 });
  expect(summary.totalRevenue - diesel - mileage - serviceFees).toBe(summary.netProfit);
  expect(topTransporters).toEqual([{ name: 'Ann', trips: 4, revenue: summary.totalRevenue }]);
});
