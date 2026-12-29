package com.safesignal.service;

import com.safesignal.domain.ShelterMarkerDto;
import com.safesignal.mapper.FavoriteMapper;
import com.safesignal.mapper.ShelterMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FavoriteService {
    private final FavoriteMapper favMapper;
    private final ShelterMapper shelterMapper;

    @Transactional(readOnly = true)
    public List<ShelterMarkerDto> list(long memberId) { return favMapper.findByMember(memberId); }

    @Transactional
    public void add(long memberId, long shelterId) {
        if (!shelterMapper.exists(shelterId))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        favMapper.insert(memberId, shelterId);
    }

    @Transactional
    public void remove(long memberId, long shelterId) { favMapper.delete(memberId, shelterId); }
}