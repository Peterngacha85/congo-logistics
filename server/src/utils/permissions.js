const { ROLES } = require('../config/constants');

const sameId = (a, b) => !!a && !!b && String(a) === String(b);

// Mirrors who can already see / submit each kind of record: trips are scoped to
// the branch, trucks and drivers follow their list endpoints' visibility rule.
// `canEdit` covers adding images, and for drivers also editing their details.
function getPermissions(user, entityType, entity) {
  if (user.role === ROLES.SUPER_ADMIN) return { canView: true, canEdit: true };

  if (entityType === 'TRIP') {
    const own = sameId(entity.branchId, user.branchId);
    return { canView: own, canEdit: own };
  }
  if (entityType === 'USER') {
    const self = sameId(entity._id, user.userId);
    return { canView: self || sameId(entity.branchId, user.branchId), canEdit: self };
  }

  const branchIds = entityType === 'TRUCK' ? [entity.branchId].filter(Boolean) : entity.branchIds;
  const isCreator = sameId(entity.createdBy, user.userId);
  const isApproved = entity.approvalStatus === 'APPROVED';
  const inBranch = branchIds.some((id) => sameId(id, user.branchId));
  return {
    canView: isCreator || (isApproved && (inBranch || branchIds.length === 0)),
    canEdit: isCreator || (isApproved && inBranch)
  };
}

module.exports = { sameId, getPermissions };
