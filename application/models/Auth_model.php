<?php
class Auth_model extends CI_Model {
    public function check_login($username, $password) {
        $this->db->where('username', $username);
        $this->db->where('password', $password);
        $query = $this->db->get('admins');
        
        // Eğer tam olarak 1 eşleşme varsa, giriş başarılıdır
        if ($query->num_rows() == 1) {
            return true;
        }
        return false;
    }
}