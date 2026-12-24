export default function crudRepository(model) {
  return {
    create: async function (data) {
      return await model.create(data);
    },
    getAll: async function () {
      return await model.find();
    },
    getById: async function (id) {
      return await model.findById(id);
    },
    delete: async function (id) {
      return await model.findByIdAndDelete(id);
    },
    deleteMany: async function (modelIds) {
      const response = await model.deleteMany({
        _id: {
          $in: modelIds,
        },
      });

      return response;
    },
    update: async function (id, data) {
      return await model.findByIdAndUpdate(id, data, { new: true });
    },
  };
}
