import { createLogic } from 'redux-logic';
import { selectors as profileSelectors } from 'redux/profile';
import { canManageFlags, updateCatalogFlags } from 'utils/bulkCatalogFlags';

const UPDATE_FLAGS = 'bulkCatalogFlags/UPDATE_FLAGS';
export const updateFlags = payload => ({ type: UPDATE_FLAGS, payload });

export const logic = {
  updateFlagsLogic: createLogic({
    type: UPDATE_FLAGS,
    async process({ action: { payload }, httpClient, getState }, dispatch, done) {
      const {
        resource, items, changes, isActive, onProgress, onComplete, onFailure,
      } = payload;
      const profileId = profileSelectors.getProfile(getState()).id;
      const allowed = () => {
        const state = getState();
        const profile = profileSelectors.getProfile(state);
        return isActive() && profileSelectors.isAuthenticated(state) && profile.id === profileId
          && canManageFlags(profile, resource);
      };
      try {
        if (!allowed()) throw new Error('Brak uprawnień do zmiany flag.');
        const result = await updateCatalogFlags({
          resource,
          items,
          changes,
          isActive: allowed,
          onProgress,
          request: options => httpClient.request(options),
        });
        onComplete(result);
      } catch (error) {
        onFailure(error);
      } finally {
        done();
      }
    },
  }),
};
