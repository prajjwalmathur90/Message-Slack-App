import Channel from "../schema/channel.js";
import crudRepository from "./crud.repository.js";

const channelRepository = {
  ...crudRepository(Channel),
};

export default channelRepository;
